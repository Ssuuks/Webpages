// CD-E01 L2 combat data contracts. Trusted owner schemas for C01 compileCatalog.
// Inert data only: no content callbacks, no content IDs, no per-weapon/character rule.
import { compileCatalog, CatalogError } from '../../catalog/compile.js';
import { DT } from '../../kernel/contracts.js';

// Attack classes are Catalog data (namespace l2attack, e.g. SMG/rifle/shotgun/heavy/sniper); each affinity table must
// cover every registered class exactly once x the fixed defense classes below. The engine only looks values up.
export const DEFENSE_TYPES = Object.freeze(['human', 'shield', 'large', 'building']);
export const TARGETING_MODES = Object.freeze(['forward', 'target', 'point', 'self']);
export const FILTERS = Object.freeze(['hostile', 'friendly', 'self']);
export const SELECTS = Object.freeze(['nearest', 'mostInjured']);
export const TRIGGERS = Object.freeze(['activation', 'projectile', 'hit', 'kill']);
export const STATS = Object.freeze(['attack', 'attackSpeed', 'moveSpeed']);
/** Bumped whenever any L2 rule semantics change (C01: behavior change requires explicit version). */
export const L2_RULES_VERSION = 13;
export const L2_SCHEMA_VERSION = 9;
/** S1 hit shapes (CD-E03 §6.12-11): sub-circles per entity, session-wide sub-circle total of multi-circle entities,
 *  max |offset| per axis. Hard L2 safety caps; product admission (BC) is narrower. Provisional values. */
export const MAX_SUBCIRCLES = 8;
export const MAX_SHAPE_CIRCLES = 256;
export const MAX_SHAPE_OFFSET = 16;
/** S3 slot riders: E06 production upper bound is 23 (three ammo slots + all other source-compatible grants).
 * Keep 24 as a bounded technical limit; no changes to queued-work, recursion or shape budgets. */
export const MAX_RIDERS = 24;
/** S9 parallel lane origins (CD-E03 §6.15-2): fixed keys per lane source. */
export const LANE_KEYS = Object.freeze({ body: Object.freeze(['from', 'pad', 'jitter', 'sweep']), fixed: Object.freeze(['from', 'half', 'jitter']) });
/** Time quantum: every repeating interval/period must be >= one fixed step (no sub-tick loops). */
export const MIN_INTERVAL = DT;
/** Upper bound for data coefficients/factors; keeps every derived value finite (E02-07). */
export const MAX_FACTOR = 1e4;
/** Upper bound for any data length (range, distance, radius, width); bounded spatial work (E02-R01). */
export const MAX_LENGTH = 1e4;
/** Turn rate at or above which a homing projectile can reverse within one step: 'full' guidance. */
export const FULL_TURN_DEG_PER_SEC = 180 / DT;
/** Guidance level of an ability, derived from data only: none < limited < full. */
export const GUIDANCE = Object.freeze(['none', 'limited', 'full']);
/** 능력의 유도 세기(없음 · 약함 · 완전). */
export function guidanceOf(ability) {
  const h = ability?.delivery?.kind === 'projectile' ? ability.delivery.homing : undefined;
  return !h ? 'none' : h.turnRateDeg >= FULL_TURN_DEG_PER_SEC ? 'full' : 'limited';
}
/** Scheduled records one activation may create (volley x burst shots/areas/projectiles); admission cap (E02-V3-01). */
export const MAX_SHOTS_PER_ACTIVATION = 256;
/** Records one ability keeps scheduled at attack speed 1 (records per activation x activations alive at once); admission
 *  cap so a single ability cannot flood the session-wide bound by itself (E02-V3-01). Safety limit, not balance. */
export const MAX_SUSTAINED_WORK = 2048;
/** Scheduled records an activation reserves: queued burst shots + one projectile or one (compressed) area per shot. */
export function workOf(a) { return (a.burst.count - 1) + (a.delivery.kind === 'instant' ? 0 : a.volley.count * a.burst.count); }
/** Seconds an activation keeps records scheduled (burst spread + area pulses or projectile flight). */
export function lifetimeOf(a) {
  const d = a.delivery, b = (a.burst.count - 1) * a.burst.interval.value;
  return b + (d.kind === 'area' ? d.delay.value + (d.pulses - 1) * d.interval.value : d.kind === 'projectile' && d.speed.value > 0 ? d.maxDistance.value / d.speed.value : 0);
}
const tickOk = v => v >= MIN_INTERVAL - 1e-12;

const num = (extra = {}) => ({ type: 'number', ...extra });
const opt = s => ({ ...s, optional: true });
const q = unit => ({ type: 'quantity', unit, numeric: { min: 0 } });
const len = () => ({ type: 'quantity', unit: 'M', numeric: { min: 0, max: MAX_LENGTH } });
const count1 = num({ count: true, min: 1 });
const factor = num({ min: 0, max: MAX_FACTOR });
/** Throughput caps per activation (E02-01): bounded shots, pulses and targets; values are safety limits, not balance. */
const countMax = max => num({ count: true, min: 1, max });
const enm = values => ({ type: 'enum', values: [...values] });
const rule = family => ({ type: 'rule', family });
const obj = fields => ({ type: 'object', fields });
const hitTargetFields = {
  labels: opt({ type: 'array', min: 1, max: 32, items: { type: 'string' } }),
  defenses: opt({ type: 'array', min: 1, max: 4, items: enm(DEFENSE_TYPES) }),
  definitionIds: opt({ type: 'array', min: 1, max: 32, items: { type: 'string' } }),
  tags: opt({ type: 'array', min: 1, max: 32, items: { type: 'string' } }),
  tiers: opt({ type: 'array', min: 1, max: 5, items: num({ count: true, min: 1, max: 5 }) }),
};
const affinityRow = obj({ attack: { type: 'ref', namespace: 'l2attack' }, ...Object.fromEntries(DEFENSE_TYPES.map(d => [d, num({ min: 0, max: 100 })])),
  // A body carrying one of these labels takes `value` instead of its defense column.
  labels: opt({ type: 'array', min: 1, max: 8, items: obj({ label: { type: 'string' }, value: num({ min: 0, max: 100 }) }) }) });

function semanticAffinity(t, { fail }) {
  const seen = new Set();
  t.rows.forEach((r, i) => { if (seen.has(r.attack)) fail('rows.' + i + '.attack', 'DUPLICATE_REF', 'attack class listed twice'); seen.add(r.attack);
    if (r.labels && new Set(r.labels.map(x => x.label)).size !== r.labels.length) fail('rows.' + i + '.labels', 'DUPLICATE_REF', 'label listed twice'); });
}

/** Effects reachable from an ability, in declared order. */
function effectsOf(ability, get) { return ability.effects.map(id => [id, get(id)]); }

function semanticEffect(e, { get, fail }) {
  const op = e.op.kind, has = k => Object.hasOwn(e, k);
  if (has('duration') !== has('stacking')) fail(has('duration') ? 'stacking' : 'duration', 'COMBINATION', 'duration and stacking must be declared together');
  if (has('duration') && !(e.duration.value > 0)) fail('duration.value', 'RANGE', 'positive duration required');
  if (op === 'hp') {
    if (has('interval') !== has('duration')) fail('interval', 'COMBINATION', 'periodic hp change needs both duration and interval');
    if (has('interval') && !tickOk(e.interval.value)) fail('interval.value', 'RANGE', 'interval must be at least one step');
    if (has('interval') !== has('group')) fail('group', 'COMBINATION', 'periodic hp change requires a stack group (and only it)');
    if (has('interval') && e.stacking.policy === 'stack') fail('stacking.policy', 'COMBINATION', 'periodic hp uses group strongest rule, not stack');
  } else if (op === 'stat' || op === 'restrict') {
    if (op === 'stat' && has('group') && e.stacking?.policy === 'stack') fail('stacking.policy', 'COMBINATION', 'grouped stat uses group strongest rule, not stack');
    if (!has('duration')) fail('duration', 'COMBINATION', op + ' requires duration');
    if (has('interval')) fail('interval', 'COMBINATION', op + ' has no interval');
  } else if (has('duration') || has('interval')) fail('duration', 'COMBINATION', op + ' is instantaneous');
  if (op !== 'hp' && op !== 'stat' && has('group')) fail('group', 'COMBINATION', 'group applies to periodic hp and stat only');
  if (has('hitTarget') && e.trigger !== 'hit' && e.trigger !== 'kill') fail('hitTarget', 'COMBINATION', 'hitTarget requires hit or kill trigger');
  if (has('hitTarget') && (!Object.keys(e.hitTarget).length || e.hitTarget.any?.some(x => !Object.keys(x).length))) fail('hitTarget', 'REQUIRED', 'empty target filter or alternative');
  if (op === 'execute' && !has('when')) fail('when', 'COMBINATION', 'execute requires an explicit condition');
  if (op === 'restrict' && !e.op.move && !e.op.attack) fail('op', 'COMBINATION', 'restrict must block move or attack');
  if (op === 'displace' && !(e.op.distance.value > 0)) fail('op.distance.value', 'RANGE', 'positive distance required');
  if (has('stacking')) {
    const s = e.stacking;
    if (s.policy !== 'stack' && s.max !== 1) fail('stacking.max', 'COMBINATION', s.policy + ' keeps one instance');
  }
  if (has('chance') && (e.chance <= 0 || e.chance >= 1)) fail('chance', 'RANGE', 'chance must be in (0,1); omit for certain');
  if (has('limit')) {
    const l = e.limit;
    if (!Object.hasOwn(l, 'perActivation') && !Object.hasOwn(l, 'targetCooldown')) fail('limit', 'REQUIRED', 'empty limit');
    if (Object.hasOwn(l, 'targetCooldown') && !(l.targetCooldown.value > 0)) fail('limit.targetCooldown.value', 'RANGE', 'positive cooldown required');
  }
  if (op === 'cast') {
    // Follow-up attack (ricochet / spread on hit or kill): origin = the hit/killed target. Depth 1, never recursive.
    if ((e.trigger !== 'hit' && e.trigger !== 'kill') || e.to !== 'target') fail('trigger', 'COMBINATION', 'cast follows a hit or kill at the target');
    const f = get(e.op.ability);
    if (f.delivery.kind !== 'instant') fail('op.ability', 'COMBINATION', 'follow-up ability must be instant');
    if (f.targeting.mode !== 'self' && f.targeting.mode !== 'target') fail('op.ability', 'COMBINATION', 'follow-up ability targets self (around origin) or target (next from origin)');
    if (f.burst.count !== 1 || f.volley.count !== 1) fail('op.ability', 'COMBINATION', 'follow-up ability is a single application');
    for (const id of f.effects) {
      const x = get(id);
      if (x?.op.kind === 'cast') fail('op.ability', 'COMBINATION', 'follow-up cannot cast again');
      // A follow-up runs only its hit pipeline (depth 1): activation/kill/projectile effects would be silently ignored (E02-V3-05).
      if (x && x.trigger !== 'hit') fail('op.ability', 'COMBINATION', 'follow-up ability effects must trigger on hit');
    }
  } else if (e.trigger !== 'hit' && e.to !== 'self') fail('to', 'COMBINATION', e.trigger + ' trigger applies to self only');
  if (op === 'hp' && e.op.mode === 'damage' && e.to === 'self' && e.trigger === 'hit') fail('to', 'COMBINATION', 'self damage on hit is not supported');
}

/** S9 lane admission, shared by catalog compile and engine plan admission (restore/spawn/setAbilities read compiled
 *  plans). Returns [code, message] or null. Keys and ranges are fixed (v4.3): body -> pad, fixed -> half, jitter 0..1. */
export function laneProblem(a) {
  const l = a.volley.lane;
  if (!l || typeof l !== 'object' || Array.isArray(l)) return ['TYPE', 'lane object required'];
  const keys = LANE_KEYS[l.from];
  if (!keys) return ['ENUM', 'lane.from body|fixed'];
  for (const k of Object.keys(l)) if (!keys.includes(k)) return ['COMBINATION', 'lane.' + k + ' not allowed for from ' + l.from];
  const n = v => typeof v === 'number' && Number.isFinite(v);
  if (l.from === 'body' && !(n(l.pad) && l.pad >= 0 && l.pad <= MAX_LENGTH)) return ['RANGE', 'lane.pad 0..' + MAX_LENGTH + ' required'];
  if (l.from === 'fixed' && !(n(l.half) && l.half > 0 && l.half <= MAX_LENGTH)) return ['RANGE', 'lane.half (0,' + MAX_LENGTH + '] required'];
  if (!(n(l.jitter) && l.jitter >= 0 && l.jitter <= 1)) return ['RANGE', 'lane.jitter 0..1 required'];
  // sweep: the width is cut into equal sectors and each activation fires from the next one (left, right, ...).
  if (l.sweep !== undefined && !(Number.isSafeInteger(l.sweep) && l.sweep >= 2 && l.sweep <= 8)) return ['RANGE', 'lane.sweep 2..8'];
  if (l.sweep !== undefined && a.burst.count !== 1) return ['COMBINATION', 'lane.sweep turns per activation: burst.count 1 only'];
  if (a.delivery.kind !== 'projectile') return ['COMBINATION', 'lane needs projectile delivery'];
  if (a.targeting.mode !== 'forward' && a.targeting.mode !== 'target') return ['COMBINATION', 'lane needs forward or target mode'];
  return null;
}

function semanticAbility(a, { get, fail }) {
  const has = k => Object.hasOwn(a, k);
  const d = a.delivery.kind, sh = a.shape.kind, mode = a.targeting.mode;
  if (!tickOk(a.period.value)) fail('period.value', 'RANGE', 'period must be at least one step');
  if (new Set(a.effects).size !== a.effects.length) fail('effects', 'DUPLICATE_REF', 'the same effect may be referenced once per ability');
  if (a.damageLabels && new Set(a.damageLabels.map(x => x.label)).size !== a.damageLabels.length) fail('damageLabels', 'DUPLICATE_REF', 'label listed twice');
  if (!(a.range.value > 0)) fail('range.value', 'RANGE', 'positive range required');
  if ((mode === 'target' || mode === 'point') !== Object.hasOwn(a.targeting, 'select'))
    fail('targeting.select', 'COMBINATION', 'select is required for target/point and forbidden otherwise');
  if (a.targeting.lead === true && (mode !== 'point' || a.filter !== 'hostile' || d !== 'area' || a.delivery.anchor !== 'fixed' || !(a.delivery.delay.value > 0)))
    fail('targeting.lead', 'COMBINATION', 'lead is for hostile fixed areas that land after a delay');
  if (a.autoTrigger === 'continuous' && (mode !== 'forward' || d !== 'projectile'))
    fail('autoTrigger', 'COMBINATION', 'continuous fire requires a forward projectile');
  if (a.filter === 'self' && mode !== 'self') fail('filter', 'COMBINATION', 'self filter requires self targeting');
  // A body lane template carries its fan before the shot table sets the count.
  if (a.volley.count === 1 && a.volley.spreadDeg !== 0 && !a.volley.lane) fail('volley.spreadDeg', 'COMBINATION', 'single volley has no spread');
  if (Object.hasOwn(a.volley, 'lane')) { const why = laneProblem(a); if (why) fail('volley.lane', why[0], why[1]); }
  // Point mode commits one ground point; every shot of every burst goes to that point (E02-V3-03), so no fan spread.
  if (mode === 'point' && a.volley.spreadDeg !== 0) fail('volley.spreadDeg', 'COMBINATION', 'point targeting has no spread (all shots land on the committed point)');
  if (a.volley.count * a.burst.count > MAX_SHOTS_PER_ACTIVATION) fail('volley.count', 'RANGE', 'volley x burst exceeds ' + MAX_SHOTS_PER_ACTIVATION + ' per activation');
  else if (tickOk(a.period.value) && workOf(a) * Math.ceil(lifetimeOf(a) / a.period.value + 1) > MAX_SUSTAINED_WORK)
    fail('period.value', 'RANGE', 'sustained scheduled work exceeds ' + MAX_SUSTAINED_WORK + ' records at attack speed 1');
  if ((a.burst.count > 1) !== (a.burst.interval.value > 0)) fail('burst.interval', 'COMBINATION', 'burst interval must be positive iff count > 1');
  if (a.burst.count > 1 && !tickOk(a.burst.interval.value)) fail('burst.interval.value', 'RANGE', 'burst interval must be at least one step');
  if (a.burst.reaim === true && (mode !== 'target' || d !== 'projectile' || a.filter !== 'hostile' || a.burst.count <= 1 || a.delivery.homing)) fail('burst.reaim', 'COMBINATION', 'reaim is for straight hostile target bursts');
  if (d === 'projectile') {
    const p = a.delivery;
    if (mode === 'self') fail('targeting.mode', 'COMBINATION', 'projectile cannot be self-targeted');
    if (!(p.speed.value > 0) || !(p.maxDistance.value > 0)) fail('delivery', 'RANGE', 'positive speed and maxDistance required');
    if (sh !== 'single' && sh !== 'circle') fail('shape.kind', 'COMBINATION', 'projectile impact is single or circle');
    if (sh === 'circle' && p.pierce.maxTargets !== 1) fail('delivery.pierce.maxTargets', 'COMBINATION', 'area impact consumes the projectile');
    if (p.pierce.maxTargets === 1 && p.pierce.retain !== 1) fail('delivery.pierce.retain', 'COMBINATION', 'retain applies only to piercing');
    if (Object.hasOwn(p, 'homing')) {
      if (mode !== 'target') fail('delivery.homing', 'COMBINATION', 'homing tracks the selected target (target mode)');
      if (!(p.homing.turnRateDeg > 0)) fail('delivery.homing.turnRateDeg', 'RANGE', 'positive turn rate');
    }
  } else {
    if (sh === 'single' && mode !== 'target') fail('shape.kind', 'COMBINATION', 'single shape needs a specific target');
    if (sh === 'circle' && mode === 'forward') fail('shape.kind', 'COMBINATION', 'forward circle has no center; use self or point');
  }
  if (d === 'area') {
    const z = a.delivery;
    if ((z.pulses > 1) !== (z.interval.value > 0)) fail('delivery.interval', 'COMBINATION', 'pulse interval must be positive iff pulses > 1');
    if (z.pulses > 1 && !tickOk(z.interval.value)) fail('delivery.interval.value', 'RANGE', 'pulse interval must be at least one step');
    if (sh === 'single') fail('shape.kind', 'COMBINATION', 'area judges a space; a fixed area cannot follow a single target');
    if (z.anchor === 'source' && mode !== 'self' && mode !== 'forward') fail('delivery.anchor', 'COMBINATION', 'source anchor needs self/forward');
  }
  if (has('chain')) {
    const c = a.chain;
    if (sh !== 'single' || d === 'area') fail('chain', 'COMBINATION', 'chain continues a single-target hit (instant or projectile)');
    if (d === 'projectile' && a.delivery.pierce.maxTargets !== 1) fail('chain', 'COMBINATION', 'chain and pierce are exclusive');
    if (!(c.range.value > 0) || !(c.falloff > 0)) fail('chain', 'RANGE', 'positive chain range and falloff');
  }
  if (sh === 'cone' && !(a.shape.angleDeg > 0)) fail('shape.angleDeg', 'RANGE', 'positive cone angle');
  if ((sh === 'line') && (!(a.shape.length.value > 0) || !(a.shape.width.value > 0))) fail('shape', 'RANGE', 'positive line size');
  if ((sh === 'circle' || sh === 'cone') && !(a.shape.radius.value > 0)) fail('shape.radius.value', 'RANGE', 'positive radius');
  let damages = false;
  for (const [id, e] of effectsOf(a, get)) {
    if (e.op.kind === 'hp' && e.op.mode === 'damage') damages = true;
    if (e.trigger === 'projectile' && d !== 'projectile') fail('effects', 'COMBINATION', id + ' needs projectile delivery');
    if (e.to === 'target' && e.trigger === 'hit') {
      const hostileOnly = (e.op.kind === 'hp' && e.op.mode === 'damage') || e.op.kind === 'execute' || e.op.kind === 'displace' || e.op.kind === 'cast';
      const friendlyOnly = e.op.kind === 'hp' && e.op.mode === 'heal';
      if (hostileOnly && a.filter !== 'hostile') fail('filter', 'COMBINATION', id + ' targets hostile only');
      if (friendlyOnly && a.filter === 'hostile') fail('filter', 'COMBINATION', id + ' heal cannot target hostile');
    }
  }
  if (damages !== has('attackType')) fail('attackType', 'COMBINATION', 'attackType is required iff an effect deals damage');
}

export const l2Contracts = Object.freeze({
  schemas: {
    l2attack: { fields: { basePower: opt(factor) } },
    l2affinity: { fields: { rows: { type: 'array', min: 1, max: 32, items: affinityRow } }, semantic: semanticAffinity },
    l2effect: {
      fields: {
        trigger: enm(TRIGGERS), to: enm(['target', 'self']), op: rule('l2op'),
        duration: opt(q('Sec')), interval: opt(q('Sec')),
        stacking: opt(obj({ policy: enm(['refresh', 'stack', 'ignore']), max: num({ count: true, min: 1, max: 100 }) })),
        group: opt({ type: 'string' }),
        when: opt({ type: 'condition' }), chance: opt(num({ probability: true })),
        // AND across fields, OR within lists; optional one-level union of alternatives (still one effect application).
        hitTarget: opt(obj({ ...hitTargetFields, any: opt({ type: 'array', min: 1, max: 8, items: obj(hitTargetFields) }) })),
        targetLabels: opt({ type: 'array', min: 1, max: 32, items: { type: 'string' } }),
        limit: opt(obj({ perActivation: opt(count1), targetCooldown: opt(q('Sec')) })),
      },
      semantic: semanticEffect,
    },
    l2ability: {
      fields: {
        attackType: opt({ type: 'ref', namespace: 'l2attack' }), coefficient: factor, damageLabels: opt({ type: 'array', min: 0, max: 8, items: obj({ label: { type: 'string' }, value: factor }) }),
        period: q('Sec'), range: len(),
        targeting: obj({ mode: enm(TARGETING_MODES), select: opt(enm(SELECTS)), lead: opt({ type: 'boolean' }) }),
        autoTrigger: opt(enm(['continuous', 'onTarget'])),
        filter: enm(FILTERS),
        targetLabels: opt({ type: 'array', min: 1, max: 32, items: { type: 'string' } }),
        // S9 (rules 6): lane is checked by laneProblem (fixed keys/ranges) so the same rule serves compile and restore.
        volley: obj({ count: countMax(64), spreadDeg: num({ min: 0, max: 180 }), lane: opt({ type: 'object', fields: {
          from: enm(['body', 'fixed']), pad: opt(num({ min: -1e9, max: 1e9 })), half: opt(num({ min: -1e9, max: 1e9 })), jitter: num({ min: -1e9, max: 1e9 }), sweep: opt(num({ min: -1e9, max: 1e9 })) } }) }),
        burst: obj({ count: countMax(64), interval: q('Sec'), reaim: opt({ type: 'boolean' }) }),
        delivery: rule('l2delivery'), shape: rule('l2shape'),
        effects: { type: 'array', min: 1, max: 16, items: { type: 'ref', namespace: 'l2effect' } },
        chain: opt(obj({ jumps: countMax(16), range: len(), falloff: num({ min: 0, max: 1 }) })),
      },
      semantic: semanticAbility,
    },
  },
  rules: {
    l2delivery: {
      instant: {},
      projectile: { speed: { type: 'quantity', unit: 'MPerSec', numeric: { min: 0, max: MAX_LENGTH / DT } }, radius: len(), maxDistance: len(),
        pierce: obj({ maxTargets: countMax(1000), retain: num({ probability: true }) }),
        homing: opt(obj({ turnRateDeg: num({ min: 0, max: 1e6 }), onLost: enm(['straight', 'expire']) })) },
      area: { delay: q('Sec'), pulses: countMax(600), interval: q('Sec'), anchor: enm(['fixed', 'source']) },
    },
    l2shape: {
      single: {},
      circle: { radius: len(), maxTargets: countMax(1000) },
      line: { length: len(), width: len(), maxTargets: countMax(1000) },
      cone: { radius: len(), angleDeg: num({ min: 0, max: 360 }), maxTargets: countMax(1000) },
    },
    l2op: {
      hp: { mode: enm(['damage', 'heal']), basis: enm(['unit', 'attack', 'flat', 'maxHp']), factor },
      stat: { stat: enm(STATS), multiplier: num({ min: 0, max: 100 }) },
      restrict: { move: { type: 'boolean' }, attack: { type: 'boolean' } },
      displace: { distance: len(), direction: opt(enm(['push', 'pull'])) },
      execute: {},
      cast: { ability: { type: 'ref', namespace: 'l2ability' } },
    },
  },
  // Conditions are evaluated by the L2 engine against the effect recipient only.
  variables: {
    fact: { restricted: { fields: {} }, 'has-effect': { fields: { effect: { type: 'ref', namespace: 'l2effect', allowCycle: true } } } },
    metric: { 'hp-ratio': { fields: {}, value: num({ min: 0, max: 1 }) } },
  },
});

/** Explicit profile: fixture for tests/harness; product admission is a later A01/CD-M decision.
 *  Always the current L2 schema/rules version (sessions reject any other). Every affinity table must cover every
 *  registered attack class (missing -> REQUIRED; duplicate -> DUPLICATE_REF; unregistered -> REF_MISSING). */
export function compileL2Catalog({ profile, definitions }) {
  const c = compileCatalog({ schemaVersion: L2_SCHEMA_VERSION, rulesVersion: L2_RULES_VERSION, profile, definitions }, l2Contracts);
  assertAffinityCoverage(c);
  return c;
}
/** 상성표가 모든 공격 종류를 빠짐없이 다루는지 검사한다. */
export function assertAffinityCoverage(c) {
  const classes = c.list('l2attack').map(d => d.id);
  for (const t of c.list('l2affinity')) {
    const have = new Set(t.data.rows.map(r => r.attack));
    for (const a of classes) if (!have.has(a))
      throw new CatalogError({ source: t.source, namespace: t.namespace, id: t.id, field: 'data.rows' }, 'REQUIRED', 'affinity misses attack class ' + a);
  }
}
