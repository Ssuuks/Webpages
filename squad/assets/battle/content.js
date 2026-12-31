// CD-E04 BC — BattleContent assembly (CD-E03 §8.1, §6.15). Immutable output, no play state, no content-ID branches.
// Two catalogs: the L2 catalog (compileL2Catalog) and the battle domain catalog (compileCatalog, BATTLE_* versions).
// Body weapon shot-count variants are generated deterministically BEFORE L2 compile, so they are part of the L2
// contentHash/definitions (never created at run time). Identity = P01 productIdentity over both catalogs (async, here only).
// Not wired into the product (E07). Fixture content uses the product profile so identity is never bypassed.
import { compileCatalog, CatalogError } from '../catalog/compile.js';
import { ValidationError } from '../kernel/contracts.js';
import { productIdentity } from '../persistence/envelope.js';
import { compileL2Catalog, DEFENSE_TYPES, MAX_LENGTH } from './l2/contracts.js';
import { MAX_MAGNITUDE, createL2Session } from './l2/engine.js';
import { ROAD, EDGE, fairWarn, hitHalf, heroDepthOffset } from './geometry.js';

export const BATTLE_RULES_VERSION = 12;
export const BATTLE_SCHEMA_VERSION = 7;
/** Body shot-count tiers (CD-E03 §6.15-1): at most 12 tiers per profile, at most 12 shots per tier. */
export const MAX_SHOT_TIERS = 12;
export const MAX_SHOTS = 12;
/** Formation half-width cap (§6.15-3, V1-02): one engine constant for every run, not content data.
 *  It also satisfies the R <= ROAD/3 ceiling; bsquad has no cap field, so any other value is refused as an unknown key. */
export const SQUAD_R_CAP = 1.4;
if (!(SQUAD_R_CAP <= ROAD / 3)) throw new Error('SQUAD_R_CAP exceeds ROAD/3');
export const LOSS_UNITS = Object.freeze(['hit', 'activation', 'own', 'inherit']);
export const THREATS = Object.freeze(['normal', 'heavy']);
export const TARGET_POLICIES = Object.freeze(['nearest', 'frontmost', 'highestHp', 'densest', 'highestTier', 'valueTarget']);
/** Most levels a special or a modifier can declare (CD-E05-A, provisional). */
export const MAX_LEVEL = 10;
/** Modifier owners in their fixed contribution order inside one bmod (§7.6): kit passive, command, skill timer. */
export const MOD_OWNERS = Object.freeze(['kit', 'cmd', 'skill']);
/** Typed modifier contribution points (CD-E03 §7.1, §7.6). Each point has ONE owner module that reads it at a fixed
 *  stage; nothing else interprets it. `value[lv-1]` is the per-level value. E05-B/C extend this table with BE/BF/BD
 *  points (owner + value range) and read them with modsAt(); no other registration path exists.
 *  loss.reduce  BS stage 1: amount *= 1 - v            loss.contact BS stage 2 (contact units only): amount *= 1 - v
 *  loss.evade   BS stage 3: each soldier blocked w.p. v  loss.revive  BS stage 6: fixed or reference-relative recovery after a loss unit
 *  death.guard  BS stage 7 (before the special death roll): the special is kept w.p. v
 *  heal.periodic BS R5: v soldiers/s back from the pool (of:'lost' = v of pool; of:'segmentPeak' = v of segment peak per second)  heal.mul BS: pool returns (port + periodic) *= v
 *  gain.mul     BS gain pipeline (not gates): amount *= v gate.reduce BS gate path: a gate loss is cut by v (separate)
 *  attack.mul / attack.speed  BA base attack / attackSpeed *= v (per source kind)
 *  attack.rider BA S3 rider ids[lv-1] on hostile damage slots   attack.profile BA body profile axis key
 *  Composition across instances (one instance per (mod, owner, src), §7.6 A1/A4/A5): multipliers (attack.*,
 *  gain, heal) multiply; reductions (loss.reduce/contact, gate.reduce) multiply their residuals (1 - v) and are made
 *  whole once; heal.periodic adds; evade draws independently per source; profile picks one key; revive and guard fire
 *  per source. Riders dedupe by rider id and keep the first MAX_RIDERS (L2 S3 technical contract, not source stacking). */
export const MOD_POINTS = Object.freeze({
  'loss.reduce': { owner: 'BS', min: 0, max: 1 }, 'loss.contact': { owner: 'BS', min: 0, max: 1 }, 'loss.evade': { owner: 'BS', min: 0, max: 1 },
  'loss.revive': { owner: 'BS', min: 1, max: 1e6 }, 'death.guard': { owner: 'BS', min: 0, max: 1 },
  'heal.periodic': { owner: 'BS', min: 0, max: 1e6 }, 'heal.mul': { owner: 'BS', min: 0, max: 100 }, 'gain.mul': { owner: 'BS', min: 0, max: 100 },
  'gate.reduce': { owner: 'BS', min: 0, max: 1 },
  'attack.mul': { owner: 'BA', min: 0, max: 1e6 }, 'attack.speed': { owner: 'BA', min: 0, max: 100 },
  'attack.rider': { owner: 'BA', min: 0, max: 0 }, 'attack.profile': { owner: 'BA', min: 0, max: 0 },
  'kit.charge': { owner: 'BA', min: 0, max: 10 }, 'kit.duration': { owner: 'BA', min: 1, max: 10 },
  'support.amp': { owner: 'BA', min: 1, max: 2 },
  // CD-E05-B/C rows (same instance/composition rules; each point has one reader at one fixed stage):
  // foe.move      BE R4: foe walking/charge speed *= v (multiplies)      boss.rate  BE R4: boss pattern interval /= v (multiplies)
  // gate.bonus    BF R3: a positive add/mul gate adds v soldiers (adds; BS gain path, cause 'rally'); of:'gain' = v of what the gate just gave, rounded up
  // field.cross   BF R2: v extra divider crossings per divider (adds, whole)
  // facility.attack BD R5: facility attack *= v (multiplies)          facility.dur BD spawn: durability *= v (multiplies)
  'foe.move': { owner: 'BE', min: 0, max: 10 }, 'boss.rate': { owner: 'BE', min: 0.1, max: 10 },
  'gate.bonus': { owner: 'BF', min: 0, max: 1e6 }, 'field.cross': { owner: 'BF', min: 0, max: 100 },
  'facility.attack': { owner: 'BD', min: 0, max: 1e6 }, 'facility.dur': { owner: 'BD', min: 0, max: 100 },
});
/** Finite composition of multipliers (V2-01). Multiplies `values` left to right exactly like a plain product while the
 *  running value stays in normal range; outside it the mantissa is rescaled by exact powers of two, so an intermediate
 *  overflow or underflow never turns into Infinity x 0 = NaN and a later reducing factor still counts. Any 0 factor gives
 *  0 (so does a non-positive input, which the callers already treat as nothing). The result is saturated once, at the end, to `limit` (the destination's technical bound). Factors are finite >= 0
 *  (catalog admission); no per-source cap, no source-count cap. */
const P = 2 ** 500, Q = 2 ** -500;
/** 배수들을 넘침 없이 곱하고 마지막에 한도(limit)로 자른다. */
export function finiteProduct(values, limit = Number.MAX_VALUE) {
  let m = 1, e = 0;
  for (let v of values) {
    if (!(v > 0)) return 0;
    if (v > Number.MAX_VALUE) v = Number.MAX_VALUE;
    while (v >= P) { v *= Q; e += 500; }
    while (v < Q) { v *= P; e -= 500; }
    m *= v;
    while (m >= P) { m *= Q; e += 500; }
    while (m < Q) { m *= P; e -= 500; }
  }
  for (; e >= 500; e -= 500) { m *= P; if (!(m < limit)) return limit; }
  for (; e <= -500; e += 500) m *= Q;
  m *= 2 ** e;
  return m < limit ? m : limit;
}
/** Source kinds a BA contribution may target. */
export const SOURCE_KINDS = Object.freeze(['body', 'special', 'hero', 'support']);
const SOURCE_NAMESPACE = Object.freeze({ body: 'bweapon', special: 'bspecial', hero: 'bhero', support: 'bsupport' });
/** Optional definition-ID filter narrows (never expands) the existing source-kind scope. */
export function attackSourceMatches(effect, kind, defId) {
  return effect.src.includes(kind) && (effect.targetIds === undefined || effect.targetIds.includes(defId));
}
/** fieldAction kinds (BF): gatePull = the next gate row ahead has its shot-changed cells raised to their cap;
 *  pathGuard = untriggered hazards (trigger/contact props) within dist ahead are removed without effect. */
export const FIELD_ACTIONS = Object.freeze(['gatePull', 'pathGuard']);
/** Boss pattern kinds (BE, E05-B): strike = telegraphed judgement; charge = strike then the boss moves to the line end;
 *  summon = telegraphed spawn of foes (event path). */
export const PATTERN_KINDS = Object.freeze(['strike', 'charge', 'summon', 'pounce', 'combo']);
/** Summon scenes of a styled boss (boss-duel.js): wall = three moving walls, one weak; split = decoys; throw = one body. */
export const SUMMON_SCENES = Object.freeze(['wall', 'split', 'throw', 'roll']);

const num = (extra = {}) => ({ type: 'number', ...extra });
const opt = s => ({ ...s, optional: true });
const str = { type: 'string' };
const count1 = num({ count: true, min: 1 });
const pos = max => num({ min: 0, max });
const obj = fields => ({ type: 'object', fields });
const arr = (items, min, max) => ({ type: 'array', items, min, max });
const enm = values => ({ type: 'enum', values: [...values] });
const ref = namespace => ({ type: 'ref', namespace });
const slotRow = obj({ ability: str, role: str, auto: { type: 'boolean' } });
const bool = { type: 'boolean' };
// Boss duel data (boss-duel.js). size: seconds of this squad's fire, capped at a share of the boss HP.
const sizeRule = obj({ secs: pos(60), share: num({ min: 0.0001, max: 1 }) });
const restRule = obj({ time: num({ min: 0.1, max: 10 }), exposed: num({ min: 1, max: 4 }) });
// advance: every `every` s (first after `first`) the boss leaves its line at `speed` along one of its `routes`: stops in
// front of the squad, `hits` attacks at each (its close patterns at a `close` stop, basics elsewhere); then it goes back.
// trail: while bodies it sent are on the road it follows them down to this distance.
const advanceRule = obj({ first: num({ min: 0, max: 60 }), every: num({ min: 1, max: 60 }), speed: pos(30), side: opt(pos(30)), routes: arr(arr(obj({ keep: pos(40), hits: num({ count: true, min: 1, max: 4 }), close: opt(bool) }), 1, 6), 1, 4) });
const styleRule = obj({ advance: opt(advanceRule), trail: opt(pos(40)), kind: enm(['brawl', 'hold', 'hop']), speed: pos(30), side: opt(pos(30)), reach: opt(pos(8)), keep: opt(pos(40)), every: opt(pos(30)), air: opt(pos(5)) });
const comboStep = obj({ t: num({ min: 0, max: 20 }), warn: num({ min: 0.5, max: 5 }), lanes: opt(arr(num({ count: true, min: 0, max: 2 }), 1, 2)), aim: opt(bool), charge: opt(bool),
  light: opt(num({ count: true, min: 0, max: 2 })), show: opt(num({ min: 0.1, max: 5 })), feint: opt(num({ min: 0.1, max: 5 })) });
const perLevel = arr(num({ min: 0, max: 1e6 }), 1, 10);
export const RECOVERY_BASES = Object.freeze(['runStart','segmentStart','segmentFloor','segmentPeak','runPeak','current','recoverable']);
const rule = family => ({ type: 'rule', family });
// Explicit peak-scaled friendly heal packet: fraction of segmentPeak and minimum Lv1 amount.
// All recovery roles share a monotonically growing peak basis, with diminishing returns above a large formation.
export const RECOVERY_PEAK_KNEE=1000, RECOVERY_PEAK_TAIL=.25;
export const recoveryPeak = p => Math.min(p,RECOVERY_PEAK_KNEE)+Math.max(0,p-RECOVERY_PEAK_KNEE)*RECOVERY_PEAK_TAIL;
export const RECOVERY_PEAK_NOTE = '1,000명 초과분 25% 반영';
const peakHealRule = obj({fraction:pos(1),minimum:num({min:0,max:1e6})});
// Modifier contributions (tagged by point) and kit actions (tagged by action kind): closed families, no DSL.
const filters = { causes: opt(arr(str, 1, 16)), except: opt(arr(str, 1, 16)), threat: opt(enm(['normal', 'heavy'])) };
const battleRules = {
  bmodEffect: {
    'loss.reduce': { value: perLevel, ...filters }, 'loss.contact': { value: perLevel, ...filters }, 'loss.evade': { value: perLevel, ...filters },
    'loss.revive': { value: perLevel, below: opt(num({ count: true, min: 0 })),
      basis: opt(enm(RECOVERY_BASES)), method: opt(enm(['target','add','deficit'])),
      threshold: opt(obj({basis:enm(RECOVERY_BASES),ratio:num({min:0,max:10}),comparison:enm(['lt','lte'])})),
      minTroops: opt(num({count:true,min:0})), allowReinforcement:opt(bool) }, 'death.guard': { value: perLevel, ...filters },
    'heal.periodic': { value: perLevel, of: opt(enm(['lost','segmentPeak'])) }, 'heal.mul': { value: perLevel }, 'gain.mul': { value: perLevel, causes: opt(arr(str, 1, 16)) },
    'gate.reduce': { value: perLevel },
    'attack.mul': { value: perLevel, src: arr(enm(SOURCE_KINDS), 1, 4), targetIds: opt(arr(str, 1, 32)) },
    'attack.speed': { value: perLevel, src: arr(enm(SOURCE_KINDS), 1, 4), targetIds: opt(arr(str, 1, 32)) },
    'attack.rider': { ids: arr(str, 1, 10), src: arr(enm(SOURCE_KINDS), 1, 4), targetIds: opt(arr(str, 1, 32)) }, 'attack.profile': { key: str },
    'kit.charge': { value: perLevel, src: arr(enm(['hero', 'support']), 1, 2), targetIds: opt(arr(str, 1, 32)) },
    'kit.duration': { value: perLevel, src: arr(enm(['hero', 'support']), 1, 2), targetIds: opt(arr(str, 1, 32)) },
    'support.amp': { value: perLevel },
    // E05-B/C points (value per level; ranges in MOD_POINTS).
    'foe.move': { value: perLevel }, 'boss.rate': { value: perLevel }, 'gate.bonus': { value: perLevel, of: opt(enm(['gain'])) }, 'field.cross': { value: perLevel },
    'facility.attack': { value: perLevel }, 'facility.dur': { value: perLevel },
  },
  bkitAction: {
    l2Activate: { ability: str, aim: opt(enm(TARGET_POLICIES)), peakHeal: opt(peakHealRule), forwardOnly: opt(bool) },
    timedModifier: { mod: ref('bmod'), lv: opt(num({ count: true, min: 1, max: 10 })), scaleWithLevel: opt(bool), duration: opt(num({ min: 0.05, max: 600 })) },
    grantTroops: { n: opt(num({ count: true, min: 1 })), fraction: opt(num({ min: 0.000001, max: 1 })), nByLevel: opt(arr(num({ count: true, min: 1 }), 1, 10)), fractionByLevel: opt(arr(num({ min: 0.000001, max: 1 }), 1, 10)), of: opt(enm(['current'])) },
    recruitSpecial: { special: ref('bspecial') },
    fieldAction: { field: enm(FIELD_ACTIONS), dist: opt(pos(60)) },
  },
  // BE foe movement (§6.10): walk (stopAt = ranged hold distance to the squad), charge (direction fixed at telegraph start),
  // leap (landing point fixed at telegraph start), burrow (S8 'building' while underground, original class on emerge).
  bfoeMove: {
    walk: { stopAt: opt(pos(60)) },
    charge: { trigger: pos(60), warn: num({ min: 0, max: 10 }), speed: num({ min: 0.1, max: 100 }), length: num({ min: 0.1, max: 60 }) },
    leap: { trigger: pos(60), warn: num({ min: 0, max: 10 }), ability: opt(str) },
    burrow: { trigger: pos(60), time: num({ min: 0.05, max: 30 }), ability: opt(str) },
  },
  // Death behaviour (§6.13): event = payload activation at the death point; spawn = children at the death point.
  bdeath: {
    event: { ability: str, attack: pos(MAX_MAGNITUDE), team: opt(enm(['ally', 'enemy'])) },
    // hpShare: each child has this part of its parent's HP (at least its own), so a split still means two more bodies late on the road.
    spawn: { foe: ref('bfoe'), count: num({ count: true, min: 1, max: 8 }), spread: pos(4), hpShare: opt(num({ min: 0.01, max: 1 })) },
  },
  bpropMove: { sway: { amp: pos(4), period: num({ min: 0.2, max: 60 }) }, roll: { speed: pos(100) } },
  // troops: gain path; special: acquisition rules; lose: a lucky-box blank that costs n soldiers (BS gate arithmetic,
  // no combat pipeline); none: an empty box.
  breward: { troops: { n: count1 }, special: { special: ref('bspecial') }, lose: { n: count1 }, none: {}, external: { key: str } },
  bfacBehavior: {
    attack: { minRange: opt(pos(60)), mark: opt(num({ min: 0.05, max: 60 })), markFirst: opt(bool) },
    // rebuild: a broken barricade stands again at full durability after this many seconds (absent = broken for the battle).
    barricade: { rebuild: opt(num({ min: 0.5, max: 600 })) },
    supply: { every: num({ min: 0.1, max: 600 }) },
    restore: { below: opt(num({ probability: true })), every: opt(num({ min: 0.1, max: 600 })), frac: num({ probability: true }),
      budget: opt(num({ probability: true })), exclude: opt(arr(str, 1, 16)) },
  },
};
function semanticMod(m, { fail }) {
  m.effects.forEach((e, i) => {
    const p = MOD_POINTS[e.kind], len = e.kind === 'attack.rider' ? e.ids.length : e.value?.length;
    if (e.targetIds && new Set(e.targetIds).size !== e.targetIds.length) fail('effects.' + i + '.targetIds', 'COMBINATION', 'duplicate target definition ID');
    if (e.kind !== 'attack.profile' && len !== m.maxLv) fail('effects.' + i, 'RANGE', 'one value per level (maxLv ' + m.maxLv + ')');
    if (e.kind === 'loss.revive') {
      const method=e.method??'target';
      if(e.threshold && e.below!==undefined)fail('effects.'+i,'COMBINATION','one recovery threshold');
      if(method==='deficit'&&!e.basis)fail('effects.'+i,'COMBINATION','deficit recovery requires a reference basis');
      for(const v of e.value) {
        if(e.basis ? !(v>0&&v<=(method==='deficit'?1:10)) : !Number.isInteger(v)||v<1||v>p.max)
          fail('effects.'+i+'.value','RANGE','recovery requires positive bounded ratio or whole fixed troops');
      }
    } else for (const v of e.value ?? []) if (v < p.min || v > p.max) fail('effects.' + i + '.value', 'RANGE', e.kind + ' value in [' + p.min + ', ' + p.max + ']');
  });
}
function semanticKit(k, { fail }) {
  for (const d of [k, ...(k.defense ? [k.defense] : [])]) {
  const l2 = kitActions(d).filter(a => a.kind === 'l2Activate');
  for (const a of kitActions(d)) {
    if (a.kind === 'grantTroops' && ['n','fraction','nByLevel','fractionByLevel'].filter(k => a[k] !== undefined).length !== 1) fail('actions', 'COMBINATION', 'grantTroops needs exactly one fixed or level-scaled amount');
    if (a.kind === 'grantTroops' && a.of !== undefined && a.fraction === undefined && a.fractionByLevel === undefined) fail('actions', 'COMBINATION', 'grantTroops.of needs a fraction');
    if (a.kind === 'timedModifier' && a.scaleWithLevel && a.lv !== undefined) fail('actions', 'COMBINATION', 'choose fixed lv or scaleWithLevel');
  }
  for (const p of d.passive ?? []) if (p.scaleWithLevel && p.lv !== undefined) fail('passive', 'COMBINATION', 'choose fixed lv or scaleWithLevel');
  if (d.basic && l2.some(a => a.ability === d.basic.ability)) fail('basic', 'COMBINATION', 'basic and active ability IDs must differ');
  // A cast is atomic: at most one L2 activation, run first; domain actions apply only after it is accepted (§6.9).
  if (l2.length > 1) fail('actions', 'RANGE', 'at most one l2Activate per kit');
  if (d.auto?.when === 'troopsBelow' && d.auto.frac === undefined) fail('auto.frac', 'REQUIRED', 'troopsBelow needs frac');
  }
}
// chargeOnCrate: gauge gained at once when the squad opens a crate or a cage (its cooldown falls by the same share).
const kitFields = { label: str, ability: opt(str), chargeOnCrate: opt(pos(1e6)), chargeMax: pos(1e6), chargePerSec: pos(1e6), cost: pos(1e6), cd: pos(600),
  formation: opt(enm(['front','rear'])),
  basic: opt(obj({ ability: str, aim: opt(enm(TARGET_POLICIES)), visualKey: opt(str), clearFront: opt(bool), forwardOnly: opt(bool) })),
  power: opt(obj({ attackScale: arr(num({ min: 0, max: 1e6 }), 1, 10), troopInfluence: num({ min: 0, max: 1 }) })),
  crowd: opt(obj({ bonusPct: num({ count: true, min: 1, max: 100 }), fullRatio: num({ min: 1.000001, max: 100 }) })),
  actions: opt(arr(rule('bkitAction'), 1, 4)), duration: opt(num({ min: 0, max: 600 })), uses: opt(count1),
  auto: opt(obj({ when: enm(['ready', 'target', 'troopsBelow']), frac: opt(num({ probability: true })) })),
  passive: opt(arr(obj({ mod: ref('bmod'), lv: opt(num({ count: true, min: 1, max: 10 })), scaleWithLevel: opt(bool) }), 1, 4)) };
const modeKitFields = { ...kitFields, defense: opt(obj(kitFields)) };

function semanticWeapon(w, { fail }) {
  const t = w.shotTable;
  if (t[0].from !== 1) fail('shotTable.0.from', 'RANGE', 'first tier starts at N = 1');
  for (let i = 1; i < t.length; i++) {
    if (!(t[i].from > t[i - 1].from)) fail('shotTable.' + i + '.from', 'RANGE', 'tier thresholds strictly increase');
    if (!(t[i].shots > t[i - 1].shots)) fail('shotTable.' + i + '.shots', 'RANGE', 'shot counts strictly increase per tier');
  }
  const a = w.shotAttack;
  for (let i = 1; i < a.length; i++) {
    if (!(a[i].n > a[i - 1].n)) fail('shotAttack.' + i + '.n', 'RANGE', 'curve points strictly increase in N');
    // v4.3 invariant: per-shot attack never decreases in N (no total-firepower split).
    if (a[i].value < a[i - 1].value) fail('shotAttack.' + i + '.value', 'MONOTONIC', 'per-shot attack must not decrease with N');
  }
}
// Optional only for older fixture/definition inputs; production C requires complete classification.
export const TARGET_TAGS = Object.freeze(['melee','fast','ranged','tank','support','explosive','summon','control','area','burrow','drain','obstacle','reward']);
const targetFields = { tier: opt(num({ count: true, min: 1, max: 5 })),
  tags: opt(arr(enm(TARGET_TAGS), 1, TARGET_TAGS.length)), targetPriority: opt(num({ count: true, min: 0, max: 100 })) };
function semanticTarget(d, { fail }) {
  const n = ['tier','tags','targetPriority'].filter(k => d[k] !== undefined).length;
  if (n !== 0 && n !== 3) fail('tier', 'REQUIRED', 'tier, tags and targetPriority must be supplied together');
  if (d.tags && new Set(d.tags).size !== d.tags.length) fail('tags', 'RANGE', 'unique target tags');
}
function semanticProp(p, { fail }) {
  if (p.tags && new Set(p.tags).size !== p.tags.length) fail('tags', 'RANGE', 'unique target tags');
  if (p.reward?.kind === 'external' && (!p.reward.key.length || p.reward.key.length > 64)) fail('reward.key', 'RANGE', 'external reward key 1..64 chars');
  if (p.cycle && !(p.cycle.open < p.cycle.period)) fail('cycle.open', 'RANGE', 'a shutter is open for part of its period');
}
function semanticBoss(b, ctx) {
  semanticTarget(b, ctx);
  const { fail } = ctx;
  for (const [at, s] of [['style', b.style], ...b.phases.map((p, i) => ['phases.' + i + '.style', p.style])]) {
    if (!s) continue;
    if (!b.style) fail(at, 'REQUIRED', 'a phase style needs a boss style');
    if (s.advance) {
      const a = s.advance, slots = at === 'style' ? b.slots : b.phases[+at.split('.')[1]].slots, close = b.patterns.some(p => p.close && slots.some(x => x.role === p.role));
      const stops = a.routes.flat();
      if (s.kind === 'brawl' || !stops.every(x => x.keep <= s.keep)) fail(at + '.advance', 'RANGE', 'an advance comes nearer than the line the boss holds');
      if (stops.some(x => x.close) !== close) fail(at + '.advance', 'REQUIRED', 'close stops exactly when the boss has a close pattern');
    }
    if (s.trail && (s.kind !== 'hold' || !(s.trail < s.keep))) fail(at + '.trail', 'RANGE', 'only a boss that holds a line follows its bodies nearer');
    if (s.kind === 'brawl' ? !(s.side && s.reach && b.clash && b.stagger?.brawl) : s.kind === 'hold' ? !(s.side && s.keep) : !(s.keep && s.every && s.air)) fail(at, 'REQUIRED', 'missing numbers for ' + s.kind);
  }
  for (let i = 1; i < b.phases.length; i++) if (!(b.phases[i].below < b.phases[i - 1].below)) fail('phases.' + i + '.below', 'RANGE', 'phase thresholds strictly decrease');
  b.patterns.forEach((p, i) => {
    if ((p.kind === 'summon') !== (p.foe !== undefined)) fail('patterns.' + i + '.foe', 'REQUIRED', 'summon patterns (only) name a foe');
    if (p.line && p.kind !== 'summon') fail('patterns.' + i + '.line', 'RANGE', 'only a summon pattern has a line');
    if (p.kind === 'combo' ? !p.combo : p.combo !== undefined) fail('patterns.' + i + '.combo', 'REQUIRED', 'combo patterns (only) list their steps');
    if (p.kind === 'combo') p.combo.forEach((steps, v) => steps.forEach((s, n) => {
      if (!s.aim && !s.charge && !s.lanes) fail('patterns.' + i + '.combo.' + v + '.' + n, 'REQUIRED', 'a step warns lanes, the squad column or a charge');
      if (n && s.t < steps[n - 1].t) fail('patterns.' + i + '.combo.' + v + '.' + n + '.t', 'RANGE', 'steps are in time order');
      if (s.feint && n === steps.length - 1) fail('patterns.' + i + '.combo.' + v + '.' + n + '.feint', 'RANGE', 'the last step is real');
    }));
    if (!b.style && (p.scene || p.kind === 'combo' || p.kind === 'pounce' || p.close || p.size || p.quick !== undefined)) fail('patterns.' + i, 'COMBINATION', 'acts need a boss style');
    if (p.quick !== undefined && (p.kind || p.repeat || p.close || p.mix)) fail('patterns.' + i + '.quick', 'COMBINATION', 'a quick throw is a plain strike the boss adds by itself');
    if (p.rematch) {
      const { escort, swapAt, twin, barrage, secondLead, copies } = p.rematch;
      if ([escort, swapAt, twin, barrage, secondLead, copies].filter(Boolean).length !== 1 || (escort && !(p.line && p.rest)) ||
          (barrage && p.scene !== 'wall') || (!!swapAt !== !!p.rematch.spores) || (swapAt && p.scene !== 'split') || (twin && !(p.scene === 'throw' && p.recoil)) ||
          (secondLead && !['roll','wall'].includes(p.scene)) || (copies && p.scene !== 'split'))
        fail('patterns.' + i + '.rematch', 'COMBINATION', 'expected one rematch for a wave, split, wall, roll or recoil throw');
    }
    if (p.scene && p.kind !== 'summon') fail('patterns.' + i + '.scene', 'RANGE', 'only a summon pattern has a scene');
    if ((p.scene || p.size) && !p.size) fail('patterns.' + i + '.size', 'REQUIRED', 'a scene sizes its bodies');
    if (p.scene === 'wall' && !p.rest) fail('patterns.' + i + '.rest', 'REQUIRED', 'a wall ends in a rest');
    if (p.scene === 'roll' && !p.rest) fail('patterns.' + i + '.rest', 'REQUIRED', 'a rolled body ends in a rest');
    if (p.scene === 'split' && !(p.life && p.find && p.rest)) fail('patterns.' + i + '.find', 'REQUIRED', 'a split has life, find and rest');
    if (p.line && p.line.gaps >= (p.count ?? 1)) fail('patterns.' + i + '.line.gaps', 'RANGE', 'gaps leave at least one foe per row');
  });
}
function semanticFacility(f, { fail }) {
  const k = f.behavior?.kind ?? 'attack';
  if ((k === 'attack' || k === 'supply') && f.ability === undefined) fail('ability', 'REQUIRED', k + ' facility needs an ability');
  if (k === 'restore' && (f.behavior.below === undefined) === (f.behavior.every === undefined)) fail('behavior', 'RANGE', 'restore takes exactly one of below / every');
}

/** Battle domain catalog schema (E04 minimal slice; E05/E06 extend with the full inventory). */
export const battleContracts = Object.freeze({
  schemas: {
    // Body weapon profile: template L2 ability + shot-count tiers (old volleySize table) + per-shot attack curve.
    // profiles: optional profile-axis templates (ammo/evolution delivery variants) chosen by an attack.profile modifier.
    bweapon: { fields: { template: str, role: str, aim: opt(enm(TARGET_POLICIES)), profiles: opt(arr(obj({ key: str, template: str }), 1, 8)), shotTable: arr(obj({ from: count1, shots: num({ count: true, min: 1, max: MAX_SHOTS }) }), 1, MAX_SHOT_TIERS),
      shotAttack: arr(obj({ n: count1, value: pos(MAX_MAGNITUDE) }), 1, 32) }, semantic: semanticWeapon },
    bsquad: { fields: { start: count1, nMax: count1, weapon: ref('bweapon'), label: str,
      death: obj({ minLoss: count1, frac: num({ probability: true }), chance: num({ probability: true }) }), escortMin: num({ count: true, min: 0 }),
      // Recovery pool eligibility (D5): causes whose real loss never enters the pool (gates never do).
      pool: opt(obj({ exclude: arr(str, 1, 16) })) } },
    // abilities: L2 auto slots (ranged shots; same-team heal/support with an L2 friendly filter). move: BE intent rule
    // (absent = walk). evade: periodic sidestep (ai stream). death: payload/children at the L2 kill point.
    bfoe: { fields: { ...targetFields, targetLabel: opt(enm(['foe', 'prop'])), label: str, defense: enm(DEFENSE_TYPES), hp: pos(MAX_MAGNITUDE), r: pos(8), speed: pos(100), attack: pos(MAX_MAGNITUDE),
      contact: obj({ ability: str, reach: pos(8), events: opt(arr(obj({ ability: str, attack: pos(MAX_MAGNITUDE), team: enm(['ally', 'enemy']) }), 1, 4)) }), abilities: opt(arr(str, 0, 4)), move: opt(rule('bfoeMove')),
      moveScale: opt(pos(1)), // base ordinary movement scale, including encounter speed overrides
      // CD-BAL AI P0/P1 pursuit profile (BE R4): lateral cap, activation range, reaction lag, flank approach, close-range
      // rush, escort-behind-a-lead and light spread. Shared enemy data only; no per-stage enemy overrides.
      // seek: lateral drift (m/s) toward the squad for summoned bodies, which otherwise keep their line.
      // beat: marches in steps of `go` s with a halt of `rest` s between them, on the shared battle clock.
      beat: opt(obj({ go: num({ min: 0.05, max: 10 }), rest: num({ min: 0.05, max: 10 }) })),
      // pushable: false = a heavy obstacle no knockback moves (a slab must stay in the row it came with).
      pushable: opt(bool),
      // grow: a rolling body reaches radius `r` and `attack` x its spawn attack after `over` metres.
      grow: opt(obj({ over: pos(60), r: pos(8), attack: num({ min: 1, max: 10 }) })),
      seek: opt(pos(10)), steer: opt(obj({ speed: pos(100), distance: pos(60), react: opt(num({ min: 0, max: 3 })),
        flank: opt(obj({ dx: pos(4), until: pos(60) })), rush: opt(obj({ within: pos(30), mul: num({ min: 1, max: 3 }) })),
        escort: opt(obj({ reach: pos(30), gap: pos(20) })), spread: opt(pos(4)) })),
      evade: opt(obj({ every: num({ min: 0.1, max: 60 }), dx: pos(4) })), death: opt(arr(rule('bdeath'), 1, 4)),
      // drain (thief): the nearest add cell of an uncrossed gate row within reach loses frac x |base value| per second.
      drain: opt(obj({ reach: pos(30), frac: num({ min: 0, max: 10 }) })) }, semantic: semanticTarget },
    // contact.every: a persistent hazard (saw) bites again every `every` s instead of being consumed. trigger: a mine/
    // boulder telegraphs at `dist` and fires its event ability at its own point after `warn` (then it is removed).
    // reward: crate (troops) / cage (special) granted to the squad when an allied source destroys it.
    bprop: { fields: { ...targetFields, label: str, defense: enm(DEFENSE_TYPES), hp: pos(MAX_MAGNITUDE), halfX: pos(8), halfZ: pos(8), attack: pos(MAX_MAGNITUDE),
      contact: opt(obj({ ability: str, reach: pos(8), every: opt(num({ min: 0.1, max: 60 })) })), death: opt(obj({ ability: str, attack: pos(MAX_MAGNITUDE), kind: str, extra: opt(arr(obj({ ability: str, attack: pos(MAX_MAGNITUDE), team: enm(['ally', 'enemy']) }), 1, 3)) })),
      hittable: opt(bool), move: opt(rule('bpropMove')),
      // cycle (shutter): open (shots and the squad pass) for the first `open` s of every `period`, shifted by offset.
      cycle: opt(obj({ period: num({ min: 0.2, max: 60 }), open: num({ min: 0.05, max: 60 }), offset: opt(num({ min: 0, max: 60 })) })),
      trigger: opt(obj({ dist: pos(60), warn: num({ min: 0, max: 10 }), ability: str, attack: pos(MAX_MAGNITUDE), team: enm(['ally', 'enemy']) })),
      reward: opt(rule('breward')) }, semantic: semanticProp },
    // Floor zone (fire / poison fog / floor): while the squad centre is inside the stage rectangle, the zone source
    // activates its target ability on the squad body every `every` s (L2 owns damage/status).
    bzone: { fields: { label: str, ability: str, attack: pos(MAX_MAGNITUDE), every: num({ min: 0.1, max: 60 }) } },
    bboss: { fields: { ...targetFields, hpMul: opt(num({ min: 0.1, max: 10 })), label: str, defense: enm(DEFENSE_TYPES), hp: pos(MAX_MAGNITUDE), halfX: pos(8), depth: pos(8), attack: pos(MAX_MAGNITUDE),
      c02Tempo: opt(obj({ signature: arr(str, 0, 4), spread: num({ min: 0, max: .3 }), rhythmJitter: num({min: 0, max: 4}), weight: num({min: 1, max: 3}), varyOpening: opt(bool) })),
      rhythm: opt(obj({ name: str, ability: str, gaps: arr(num({ count: true, min: 0, max: 2 }), 2, 8),
        cover: opt(num({ min: .1, max: 1 })), reprise: opt(num({ min: 1, max: 60 })), below: opt(num({ min: .1, max: .9 })),
        finale: opt(obj({ pause: num({ min: .1, max: 3 }), beat: num({ min: 1, max: 3 }) })),
        beat: num({ min: 1.2, max: 3 }), delay: num({ min: 0, max: 20 }), power: num({ min: 0.1, max: 6 }), rest: restRule })),
      slots: arr(slotRow, 0, 8), move: opt(obj({ speed: pos(100), approach: opt(pos(100)), sweep: opt(obj({ edge: pos(4.4), halfX: pos(0.6), halfZ: pos(0.9), life: num({min:0.25,max:1.5}), slow: num({min:0.5,max:0.95}) })) })), clash: opt(str), gap: opt(num({ min: 0, max: 60 })), style: opt(styleRule), look: opt(str),
      phases: arr(obj({ style: opt(styleRule), below: num({ min: 0, max: 1 }), slots: arr(slotRow, 0, 8), defense: enm(DEFENSE_TYPES), depth: pos(8), rate: opt(num({ min: 0.1, max: 10 })), moveRate: opt(num({ min: 0.1, max: 10 })) }), 0, 8),
      patterns: arr(obj({ role: str, every: num({ min: 0.1, max: 600 }), warn: num({ min: 0, max: 60 }), kind: opt(enm(PATTERN_KINDS)),
        repeat: opt(obj({ count: num({ count: true, min: 2, max: 8 }), gap: num({ min: 0.05, max: 10 }) })), weight: opt(num({ min: 0.01, max: 100 })),
        // first: delay of the first start; mix: may join a running act; close: only from up close, during an advance; rest: exposed window after the act (combo, pounce, charge, wave).
        // quick: thrown when the boss has warned nothing for this many seconds, also while it walks (a circle: its origin does not matter).
        first: opt(num({ min: 0, max: 60 })), mix: opt(bool), close: opt(bool), quick: opt(num({ min: 0, max: 10 })), rest: opt(restRule), combo: opt(arr(arr(comboStep, 1, 12), 1, 8)), tempo: opt(num({ min: 0.5, max: 1 })),
        scene: opt(enm(SUMMON_SCENES)), size: opt(sizeRule), weak: opt(obj({ foe: ref('bfoe'), secs: pos(60), share: num({ min: 0.0001, max: 1 }) })), life: opt(num({ min: 1, max: 30 })), find: opt(sizeRule),
        rematch: opt(obj({ cycle: num({ count: true, min: 1 }), level: num({ count: true, min: 1 }),
          barrage: opt(obj({ gaps: arr(num({ count: true, min: 0, max: 2 }), 3, 8), beat: num({ min: 1.2, max: 3 }),
            speed: num({ min: 10, max: 14 }), distance: num({ min: 14, max: 18 }), rest: restRule })),
          escort: opt(obj({ foe: ref('bfoe'), secs: pos(60), share: pos(1), lead: pos(6), crackX: num({ min: 2, max: EDGE }) })),
          secondLead: opt(num({ min: 3, max: 6 })), copies: opt(num({ count: true, min: 2, max: 2 })),
          swapAt: opt(num({ min: 0.1, max: 0.9 })), spores: opt(obj({ radius: pos(2), seconds: pos(5) })),
          twin: opt(obj({ lead: pos(6), share: pos(1), ventShare: pos(1), first: sizeRule })) })),
        recoil: opt(obj({ ability: str, share: num({ min: 0.0001, max: 1 }), within: pos(40) })),
        foe: opt(ref('bfoe')), count: opt(num({ count: true, min: 1, max: 8 })), spread: opt(pos(4)),
        // line (summon only): `rows` rows `dz` apart, each leaving `gaps` slots empty (drawn at resolution).
        line: opt(obj({ gaps: num({ count: true, min: 0, max: 7 }), rows: opt(num({ count: true, min: 1, max: 3 })), dz: opt(pos(4)) })) }), 0, 12),
      // stagger (legacy clash knockback): `damage` taken -> `time` s without movement / pattern starts, pushed `push` m.
      stagger: opt(obj({ damage: pos(MAX_MAGNITUDE), time: num({ min: 0.05, max: 30 }), push: opt(num({ min: 0, max: 20 })), contactOnly: opt(bool), brawl: opt(sizeRule) })) }, semantic: semanticBoss },
    // levels: lv 2.. overrides (ability of the same role, attack scale); fallback: troops granted when an acquisition
    // cannot add or level the special (cap reached / max level), else the acquisition is refused.
    bspecial: { fields: { label: str, ability: str, role: str, policy: enm(['auto', 'targeted']), select: opt(enm(TARGET_POLICIES)), attackScale: pos(1000),
      levels: opt(arr(obj({ ability: opt(str), attackScale: pos(1000) }), 1, MAX_LEVEL - 1)), fallback: opt(count1), peakHeal: opt(peakHealRule) } },
    // Hero / support kit (§7.2): resource (charge/cost/cd), act duration, use cap, activation condition, typed actions,
    // passive modifiers. No actions = one l2Activate of `ability` (E04 behaviour). Supports are kits without a manual input.
    bhero: { fields: modeKitFields, semantic: semanticKit },
    bsupport: { fields: modeKitFields, semantic: semanticKit },
    // Modifier (§7.6): typed contributions per level; duration/uses are the default timer/count of an instance.
    bmod: { fields: { label: str, maxLv: num({ count: true, min: 1, max: MAX_LEVEL }), duration: opt(num({ min: 0.05, max: 3600 })), uses: opt(count1), kitOnly: opt(bool),
      effects: arr(rule('bmodEffect'), 1, 8) }, semantic: semanticMod },
    // Facility (§7.5 E03-C): behaviour kind + data (absent = attack, the E04 slice). dur: durability base (per 'troops'
    // = x squad start N), level scale 1 + 0.3(lv - 1); attack/heal scale 1 + 0.25(lv - 1). breach: takes breach cost.
    bfacility: { fields: { label: str, ability: opt(str), select: opt(enm(TARGET_POLICIES)), attack: pos(MAX_MAGNITUDE), perTroop: opt(pos(1e6)), behavior: opt(rule('bfacBehavior')),
      dur: opt(obj({ value: pos(1e6), per: enm(['flat', 'troops']) })), breach: opt(bool) }, semantic: semanticFacility },
    // Loss-unit policy owned by the root ability's domain definition (§7.1). Absent = {hit|inherit, normal}.
    // share: the loss is at least this part of the troops now, once per tick however many of these overlap; with `each`, every hit pays its own.
    bpolicy: { fields: { ability: str, lossUnit: enm(LOSS_UNITS), threat: enm(THREATS), cause: str, share: opt(num({ min: 0.001, max: 1 })), each: opt(bool) } },
  },
  rules: battleRules,
});

const fail = (ns, id, field, msg) => { throw new CatalogError({ source: 'battle-content', namespace: ns, id, field }, 'CROSS_REF', msg); };

/** Event payload abilities (§6.13): one burst and no source-bound pulse, so the temporary source can go at once. */
export const eventShape = a => a.targeting.mode !== 'target' && a.burst.count === 1 && !(a.delivery.kind === 'area' && a.delivery.anchor !== 'fixed');
/** Lane width used by the fair-telegraph check (three lanes over the road). */
export const LANE_W = (2 * ROAD) / 3;
/** Lateral distance a squad at the width cap moves to leave a pattern shape (worst case: centred on its axis). */
export function dodgeDistance(sh) {
  const half = hitHalf(SQUAD_R_CAP), q = v => (v ? v.value : 0);
  if (sh.kind === 'circle') return q(sh.radius) + half;
  if (sh.kind === 'line') return q(sh.width) / 2 + half;
  if (sh.kind === 'cone') return q(sh.radius) * Math.sin(Math.min(90, sh.angleDeg / 2) * Math.PI / 180) + half;
  return half;
}
/** True if a lateral dodge out of the shape stays inside the road (a shape wider than the road is undodgeable). */
export const dodgeable = sh => dodgeDistance(sh) <= EDGE;

/** Deterministic variant id of a template for a shot count (generated, never hand-authored). */
export const variantId = (template, shots) => template + '~x' + shots;

/** Profile-axis templates of a body weapon: the base template first, then each profile (§6.4). */
export const weaponTemplates = w => [w.template, ...(w.profiles ?? []).map(p => p.template)];
/** Template of a profile key (null / unknown key = base template). */
export const profileTemplate = (w, key) => (key == null ? w.template : w.profiles?.find(p => p.key === key)?.template ?? w.template);
/** Every L2 ability a body weapon can install (all profiles x shot tiers). */
export const weaponAbilities = w => weaponTemplates(w).flatMap(t => w.shotTable.map(r => variantId(t, r.shots)));
/** Ability and attack scale of a special at level lv (levels override from lv 2; ability inherits). */
export function specialLevel(d, lv) {
  let ability = d.ability, attackScale = d.attackScale;
  for (let i = 0; i < lv - 1 && d.levels; i++) { ability = d.levels[i].ability ?? ability; attackScale = d.levels[i].attackScale; }
  return { ability, attackScale };
}
/** 특수병 정의가 허용하는 최고 레벨. */
export const specialMaxLv = d => 1 + (d.levels?.length ?? 0);
export const specialAbilities = d => [...new Set([1, ...(d.levels ?? []).map((_, i) => i + 2)].map(lv => specialLevel(d, lv).ability))];
// A peakHeal packet uses a single immediate friendly unit-basis heal. Convert the wanted soldiers to its dedicated L2 recovery power;
// the port owns actual restoration, the outstanding loss cap and recovery rounding (no alternative heal path).
export function peakHealFactor(c,id){
  const a=c.require('l2ability',id).data;
  if(a.filter!=='friendly'||a.delivery.kind!=='instant'||a.burst.count!==1||a.volley.count!==1||a.chain||a.effects.length!==1)return 0;
  const e=c.require('l2effect',a.effects[0]).data,op=e.op;
  return e.trigger==='hit'&&e.to==='target'&&op.kind==='hp'&&op.mode==='heal'&&op.basis==='unit'?a.coefficient*op.factor:0;
}
/** Kit actions (no actions = one l2Activate of the kit ability, E04 behaviour) and the slot abilities of a kit body. */
export const kitActions = d => d.actions ?? (d.ability === undefined ? [] : [{ kind: 'l2Activate', ability: d.ability }]);
/** 영웅 · 지원 구성이 쓰는 능력 ID를 겹치지 않게 모은다. */
export const kitAbilities = d => [...new Set([d.ability, d.basic?.ability, ...kitActions(d).filter(a => a.kind === 'l2Activate').map(a => a.ability)].filter(x => x !== undefined))];
/** 방어전이면 방어전용 구성을, 아니면 원래 구성을 고른다. */
export const kitForMode = (d, mode) => mode === 'defense' && d.defense ? d.defense : d;
/** 스킬이 거는 효과의 레벨(구성 레벨을 따르거나 고정값)을 정한다. */
export const kitModLevel = (action, lv, maxLv) => action.scaleWithLevel ? Math.min(lv, maxLv) : action.lv ?? 1;
/** 병력 지원량을 기준 병력의 비율로 정하는 스킬인지 본다. */
export const usesReferenceTroops = a => a.kind === 'grantTroops' && a.of === undefined && (a.fraction !== undefined || a.fractionByLevel !== undefined);
/** Troops one grant adds: a fixed count, or a share of the reference troops (of:'current' = of the troops now). */
export function kitTroopGrant(a, lv, reference, current) {
  const at = xs => xs[Math.min(lv, xs.length) - 1];
  return a.n ?? (a.nByLevel ? at(a.nByLevel) : Math.max(1, Math.floor((a.of === 'current' ? current : reference) * (a.fraction ?? at(a.fractionByLevel)))));
}
const kitVariants = d => [d, ...(d.defense ? [d.defense] : [])];
/** S3 rider applicability (BA): only on hostile damage slots with an attack type, never repeating an own effect. */
export function riderApplies(l2, abilityId, effectId) {
  const a = l2.require('l2ability', abilityId).data;
  return a.filter === 'hostile' && a.attackType !== null && a.attackType !== undefined && !a.effects.includes(effectId);
}

function expandVariants(battle, l2Defs) {
  const byId = new Map(l2Defs.map(d => [d.id, d]));
  const out = [], seen = new Set();
  for (const w of battle.list('bweapon')) {
    const keys = (w.data.profiles ?? []).map(p => p.key);
    if (new Set(keys).size !== keys.length) fail('bweapon', w.id, 'profiles', 'duplicate profile key');
    for (const tid of weaponTemplates(w.data)) {
      const t = byId.get(tid);
      if (!t || t.namespace !== 'l2ability') fail('bweapon', w.id, 'template', 'unknown L2 ability template ' + tid);
      // P1-13: a body profile swapped by shot tiers must fire one volley per activation (burst 1).
      if (t.data.burst?.count !== 1) fail('bweapon', w.id, 'template', 'shot-tier body profile needs burst.count 1');
      if ((w.data.aim !== undefined) !== (t.data.targeting.mode === 'target')) fail('bweapon', w.id, 'aim', 'aim policy iff the template targets a selected enemy');
      for (const row of w.data.shotTable) {
        const id = variantId(t.id, row.shots);
        if (seen.has(id)) continue;
        seen.add(id);
        if (byId.has(id)) fail('bweapon', w.id, 'template', 'generated id collides with an authored definition ' + id);
        out.push({ namespace: 'l2ability', id, source: 'generated:' + w.id, data: { ...structuredClone(t.data), volley: { ...structuredClone(t.data.volley), count: row.shots } } });
      }
    }
  }
  return out;
}

/** Synchronous compile + cross validation (no identity). Throws CatalogError/ValidationError. */
export function compileBattleContent({ profile, l2, battle, affinity }) {
  const b = compileCatalog({ schemaVersion: BATTLE_SCHEMA_VERSION, rulesVersion: BATTLE_RULES_VERSION, profile, definitions: battle }, { schemas: battleContracts.schemas, rules: battleContracts.rules });
  const generated = expandVariants(b, l2);
  const c = compileL2Catalog({ profile, definitions: [...l2, ...generated] });
  c.require('l2affinity', affinity);
  const ab = (ns, id, field, v) => { if (!c.get('l2ability', v)) fail(ns, id, field, 'unknown L2 ability ' + v); return c.require('l2ability', v).data; };
  const roleTables = {};
  for (const w of b.list('bweapon')) roleTables[w.id] = Object.fromEntries(weaponAbilities(w.data).map(a => [a, w.data.role]));
  for (const f of b.list('bfoe')) {
    const ca = ab('bfoe', f.id, 'contact.ability', f.data.contact.ability);
    // §6.10: a detected contact must never be refused as out-of-range.
    if (!(ca.range.value >= f.data.contact.reach)) fail('bfoe', f.id, 'contact', 'contact ability range below contact reach');
    if (ca.targeting.mode !== 'target' || ca.delivery.kind !== 'instant') fail('bfoe', f.id, 'contact', 'contact ability is instant/target');
    for (const x of f.data.contact.events ?? []) if (!eventShape(ab('bfoe', f.id, 'contact.events', x.ability))) fail('bfoe', f.id, 'contact.events', 'contact event must be non-target, burst 1 and fixed-anchor');
    for (const x of f.data.abilities ?? []) ab('bfoe', f.id, 'abilities', x);
    if (f.data.r > 0 && 2 * f.data.r > MAX_LENGTH) fail('bfoe', f.id, 'r', 'radius');
    const mv = f.data.move;
    if (mv?.ability !== undefined) {
      const a = ab('bfoe', f.id, 'move.ability', mv.ability);
      if (a.targeting.mode !== 'self' || !eventShape(a)) fail('bfoe', f.id, 'move.ability', 'landing/emerge ability is self-targeted, burst 1 and fixed-anchor');
    }
    for (const d of f.data.death ?? []) if (d.kind === 'event' && !eventShape(ab('bfoe', f.id, 'death', d.ability))) fail('bfoe', f.id, 'death', 'event ability must be non-target, burst 1 and fixed-anchor');
  }
  for (const p of b.list('bprop')) {
    if (p.data.contact) {
      const ca = ab('bprop', p.id, 'contact.ability', p.data.contact.ability);
      if (!(ca.range.value >= p.data.contact.reach)) fail('bprop', p.id, 'contact', 'contact ability range below contact reach');
      if (p.data.contact.every !== undefined && ca.period.value > p.data.contact.every + 1e-9) fail('bprop', p.id, 'contact.every', 'every below the contact ability period');
    }
    if (p.data.death) {
      const da = ab('bprop', p.id, 'death.ability', p.data.death.ability);
      // §6.13: event ability has no source-bound schedule, so the temporary source can be removed at once.
      if (!eventShape(da)) fail('bprop', p.id, 'death.ability', 'event ability must be non-target, burst 1 and fixed-anchor');
      for (const e of p.data.death.extra ?? []) if (!eventShape(ab('bprop', p.id, 'death.extra', e.ability))) fail('bprop', p.id, 'death.extra', 'event ability must be non-target, burst 1 and fixed-anchor');
    }
    if (p.data.trigger && !eventShape(ab('bprop', p.id, 'trigger.ability', p.data.trigger.ability))) fail('bprop', p.id, 'trigger', 'trigger ability must be non-target, burst 1 and fixed-anchor');
    if (p.data.reward && p.data.hittable === false) fail('bprop', p.id, 'reward', 'a reward prop must be hittable');
  }
  for (const z of b.list('bzone')) {
    const a = ab('bzone', z.id, 'ability', z.data.ability);
    if (a.targeting.mode !== 'target' || a.delivery.kind !== 'instant') fail('bzone', z.id, 'ability', 'zone ability is instant/target');
    // A bite every `every` s must never be refused by the ability's own cooldown (base attack speed).
    if (a.period.value > z.data.every + 1e-9) fail('bzone', z.id, 'every', 'every below the ability period');
  }
  for (const x of b.list('bboss')) {
    for (const s of [...x.data.slots, ...x.data.phases.flatMap(p => p.slots)]) ab('bboss', x.id, 'slots', s.ability);
    if (x.data.clash !== undefined) {
      for (const slots of [x.data.slots, ...x.data.phases.map(p => p.slots)]) {
        const slot = slots.find(s => s.role === x.data.clash);
        if (!slot || slot.auto) fail('bboss', x.id, 'clash', 'manual clash role must exist in every phase');
        const a = ab('bboss', x.id, 'clash', slot.ability);
        if (a.targeting.mode !== 'target' || a.filter !== 'hostile' || a.delivery.kind !== 'instant') fail('bboss', x.id, 'clash', 'instant hostile target ability required');
      }
    }
    if (x.data.stagger?.contactOnly && x.data.clash === undefined) fail('bboss', x.id, 'stagger', 'contact-only stagger requires clash');
    if (x.data.rhythm) {
      const r = x.data.rhythm, a = ab('bboss', x.id, 'rhythm', r.ability);
      if (a.shape.kind !== 'line' || a.delivery.kind !== 'instant' || !dodgeable(a.shape) ||
          (r.finale && (r.gaps.length !== 8 || r.finale.beat >= r.beat)) ||
          (r.finale?.beat ?? r.beat) < fairWarn(2 * LANE_W, LANE_W)) fail('bboss', x.id, 'rhythm', 'unfair rhythm lane');
    }
    if (x.data.c02Tempo && (new Set(x.data.c02Tempo.signature).size !== x.data.c02Tempo.signature.length || x.data.c02Tempo.signature.some(role => !x.data.patterns.some(p => p.role === role && p.quick === undefined)))) fail('bboss',x.id,'c02Tempo.signature','signature must name existing non-filler attacks');
    const roles = new Set(x.data.slots.map(s => s.role));
    for (const p of x.data.patterns) if (!roles.has(p.role) && !x.data.phases.some(ph => ph.slots.some(s => s.role === p.role))) fail('bboss', x.id, 'patterns', 'pattern role has no slot ' + p.role);
    // V1-05 / E05-B telegraph contract: a telegraph fixes its point (and the boss origin, which holds still while a
    // telegraph is pending) at its start and draws the judged shape there, so a pattern ability is point-targeted, one
    // shot, no chain, instant or a fixed-anchor area, with a circle/line/cone shape (line/cone from the boss origin).
    // A charge needs a line. Fairness (§6.10): warn + area delay >= fairWarn(dodge distance) for a squad at the cap.
    for (const p of x.data.patterns) {
      if (p.kind === 'summon') continue;
      // A combo step warns a lane, the squad column or a charge with its own time; each must be leavable like a strike.
      if (p.kind === 'combo') {
        const lane = [...x.data.slots, ...x.data.phases.flatMap(ph => ph.slots)].find(s => s.role === p.role), shape = c.require('l2ability', lane.ability).data.shape, need = fairWarn(dodgeDistance(shape), LANE_W);
        if (shape.kind !== 'line' || !dodgeable(shape)) fail('bboss', x.id, 'patterns', 'combo lane must be a leavable line: ' + lane.ability);
        for (const steps of p.combo) for (const s of steps) {
          if (s.warn * (p.tempo ?? 1) + 1e-9 < need) fail('bboss', x.id, 'patterns', 'unfair combo step of ' + p.role + ': ' + s.warn);
          if (s.charge && ![x.data.slots, ...x.data.phases.map(ph => ph.slots)].filter(list => list.some(k => k.role === p.role)).every(list => list.some(k => k.role === 'charge'))) fail('bboss', x.id, 'patterns', 'a combo charge needs a charge slot');
        }
        continue;
      }
      const abs = [...x.data.slots, ...x.data.phases.flatMap(ph => ph.slots)].filter(s => s.role === p.role).map(s => s.ability);
      for (const id of abs) {
        const a = c.require('l2ability', id).data, d = a.delivery;
        if (a.targeting.mode !== 'point' || !['circle', 'line', 'cone'].includes(a.shape.kind) || a.burst.count !== 1 || a.volley.count !== 1 || a.chain
          || !(d.kind === 'instant' || (d.kind === 'area' && d.anchor === 'fixed')))
          fail('bboss', x.id, 'patterns', 'pattern ability must be point / one shot / instant or fixed area / circle|line|cone: ' + id);
        if (p.quick !== undefined && a.shape.kind !== 'circle') fail('bboss', x.id, 'patterns', 'a quick throw lands in a circle: ' + id);
        if (p.kind === 'charge' && a.shape.kind !== 'line') fail('bboss', x.id, 'patterns', 'charge pattern needs a line ability: ' + id);
        const warn = p.warn + (d.kind === 'area' ? d.delay.value : 0), need = fairWarn(dodgeDistance(a.shape), LANE_W);
        // A cone's dodge distance is its far-end width, so only constant-width shapes are checked against the road.
        if (a.shape.kind !== 'cone' && !dodgeable(a.shape)) fail('bboss', x.id, 'patterns', 'undodgeable shape for ' + id + ': leaving it takes ' + dodgeDistance(a.shape).toFixed(2) + ' m, the road gives ' + EDGE);
        if (warn + 1e-9 < need) fail('bboss', x.id, 'patterns', 'unfair telegraph for ' + id + ': warn ' + warn + ' < ' + need.toFixed(3));
      }
    }
  }
  for (const x of b.list('bspecial')) {
    for (const a of specialAbilities(x.data)) { ab('bspecial', x.id, 'ability', a); if(x.data.peakHeal&&!peakHealFactor(c,a))fail('bspecial',x.id,'peakHeal','requires one instant friendly unit-basis healing pulse'); }
    if (x.data.policy === 'targeted' && !x.data.select) fail('bspecial', x.id, 'select', 'targeted special needs a policy');
  }
  const maxLv = id => b.require('bmod', id).data.maxLv;
  for (const ns of ['bhero', 'bsupport']) for (const x of b.list(ns)) for (const d of kitVariants(x.data)) {
    for (const a of kitAbilities(d)) ab(ns, x.id, 'actions', a);
    if (d.basic) {
      const a = ab(ns, x.id, 'basic', d.basic.ability);
      if (ns !== 'bhero' || a.filter !== 'hostile' || !a.attackType) fail(ns, x.id, 'basic', 'only heroes may have hostile basic attack');
      if (['target','point'].includes(a.targeting.mode) && d.basic.aim === undefined) fail(ns, x.id, 'basic.aim', 'target/point requires aim policy');
      if (d.basic.clearFront && !(a.targeting.mode === 'point' && a.shape.kind === 'circle' && a.delivery.kind === 'area' && a.delivery.anchor === 'fixed'))
        fail(ns, x.id, 'basic.clearFront', 'requires a fixed point circle area');
    }
    for (const aim of [d.basic, ...kitActions(d).filter(a => a.kind === 'l2Activate')]) if (aim?.forwardOnly) {
      const a = ab(ns, x.id, 'forwardOnly', aim.ability);
      if (a.filter !== 'hostile' || !['target','point'].includes(a.targeting.mode))
        fail(ns, x.id, 'forwardOnly', 'requires a hostile target/point attack');
    }
    for (const a of kitActions(d)) {
      if (a.kind === 'timedModifier' && (a.lv ?? 1) > maxLv(a.mod)) fail(ns, x.id, 'actions', 'level above ' + a.mod + ' maxLv');
      if (a.kind==='l2Activate'&&a.peakHeal&&!peakHealFactor(c,a.ability))fail(ns,x.id,'peakHeal','requires one instant friendly unit-basis healing pulse');
    }
    for (const p of d.passive ?? []) if ((p.lv ?? 1) > maxLv(p.mod)) fail(ns, x.id, 'passive', 'level above ' + p.mod + ' maxLv');
  }
  // S3 riders: every (allied hostile damage slot, rider) pair the BA filter can produce must pass the L2 admission, so a
  // modifier change never fails at run time. Probed once on a throwaway L2 session (L2 owns the rule; no copy here).
  const allied = SOURCE_KINDS.flatMap(kind => b.list(SOURCE_NAMESPACE[kind]).map(x => ({ kind, id: x.id,
    abilities: kind === 'body' ? weaponAbilities(x.data) : kind === 'special' ? specialAbilities(x.data) : kitVariants(x.data).flatMap(kitAbilities) })));
  const profileKeys = new Set(b.list('bweapon').flatMap(w => (w.data.profiles ?? []).map(p => p.key)));
  let probe = null;
  for (const m of b.list('bmod')) for (const e of m.data.effects) {
    if (e.kind === 'attack.profile' && !profileKeys.has(e.key)) fail('bmod', m.id, 'effects', 'no weapon has profile ' + e.key);
    if (e.targetIds) for (const id of e.targetIds) {
      if (!e.src.some(kind => b.get(SOURCE_NAMESPACE[kind], id))) fail('bmod', m.id, 'effects.targetIds', 'unknown or out-of-scope target definition ' + id);
    }
    if (e.kind !== 'attack.rider') continue;
    const selected = new Set(allied.filter(x => attackSourceMatches(e, x.kind, x.id)).flatMap(x => x.abilities));
    for (const r of e.ids) {
      const ef = c.get('l2effect', r);
      if (!ef) fail('bmod', m.id, 'effects', 'unknown L2 effect ' + r);
      if (ef.data.trigger !== 'hit' && ef.data.trigger !== 'kill') fail('bmod', m.id, 'effects', 'rider trigger hit|kill: ' + r);
      for (const a of selected) {
        if (!riderApplies(c, a, r)) continue;
        probe ??= createL2Session({ catalog: c, affinity, seed: 1 });
        try {
          probe.spawn({ label: 'probe', team: 'ally', defense: 'human', vitals: 'port', portAffinity: 'none', x: 0, z: 0, r: 0.3, attack: 1, attackSpeed: 1, moveSpeed: 0,
            killable: false, displaceable: false, hittable: false, guidance: 'none', abilities: [{ ability: a, auto: false, riders: [r] }], reactions: [] });
        } catch (err) { fail('bmod', m.id, 'effects', 'rider ' + r + ' not admissible on ' + a + ': ' + err.message); }
      }
    }
  }
  for (const x of b.list('bfacility')) {
    if (x.data.ability === undefined) continue;
    const a = ab('bfacility', x.id, 'ability', x.data.ability), k = x.data.behavior?.kind ?? 'attack';
    if (k === 'attack' && a.targeting.mode !== 'self' && a.targeting.mode !== 'forward' && !x.data.select) fail('bfacility', x.id, 'select', 'targeted/point facility needs a policy');
    if (k === 'supply' && (a.targeting.mode !== 'target' || a.filter !== 'friendly')) fail('bfacility', x.id, 'ability', 'supply ability targets a friendly body');
  }
  for (const x of b.list('bpolicy')) ab('bpolicy', x.id, 'ability', x.data.ability);
  const policies = {};
  for (const x of b.list('bpolicy')) { if (policies[x.data.ability]) fail('bpolicy', x.id, 'ability', 'one policy per ability'); policies[x.data.ability] = Object.freeze({ ...x.data }); }
  // Contact abilities (§6.10) mark their loss units as contact for the stage-2 contribution (data, no ID branch).
  const contacts = new Set([...b.list('bfoe').map(f => f.data.contact.ability), ...b.list('bprop').filter(p => p.data.contact).map(p => p.data.contact.ability),
    ...b.list('bboss').flatMap(x => [...x.data.patterns.filter(p => p.kind === 'charge').map(p => p.role), ...(x.data.clash ? [x.data.clash] : [])].flatMap(role => [...x.data.slots, ...x.data.phases.flatMap(ph => ph.slots)].filter(s => s.role === role).map(s => s.ability)))]);
  // Same-stage contributions follow the catalog declaration order (canonical id order), then MOD_OWNERS (§7.6).
  const modOrder = Object.fromEntries(b.list('bmod').map((m, i) => [m.id, i]));
  return Object.freeze({ profile, l2: c, battle: b, affinity, policies: Object.freeze(policies), roleTables: Object.freeze(roleTables),
    contacts: Object.freeze([...contacts].sort()), modOrder: Object.freeze(modOrder) });
}

/** Margin added to the activation window over the longest allied reach + largest enemy body half-extent (§6.1, V1-04). */
export const WINDOW_MARGIN = 1;

/** Upper bound of how far ahead of its caster an allied ability can affect a body (§6.1, V1-04): selection range or
 *  projectile travel (+ projectile radius), plus the judged shape extent, chain jumps and onHit cast follow-ups. */
export function abilityReach(l2, abilityId, seen = new Set()) {
  if (seen.has(abilityId)) return 0;
  seen.add(abilityId);
  const a = l2.require('l2ability', abilityId).data, d = a.delivery, sh = a.shape;
  const travel = d.kind === 'projectile' ? Math.max(a.range.value, d.maxDistance.value + d.radius.value) : a.range.value;
  const extent = sh.kind === 'circle' || sh.kind === 'cone' ? sh.radius.value : sh.kind === 'line' ? sh.length.value : 0;
  const chain = a.chain ? a.chain.jumps * a.chain.range.value : 0;
  let follow = 0;
  for (const id of a.effects) { const e = l2.require('l2effect', id).data; if (e.op.kind === 'cast') follow = Math.max(follow, abilityReach(l2, e.op.ability, new Set(seen))); }
  return travel + extent + chain + follow;
}
/** Largest enemy body half-extent a StageSpec can place (spawn compares the center z with the window edge). */
function stageBodyReach(content, stage) {
  let r = 0;
  const foe = (id, seen = new Set()) => {
    if (seen.has(id)) return; seen.add(id);
    const d = content.battle.require('bfoe', id).data;
    // Children appear at the parent's death point, inside the window already; their body extent still counts (E05-B).
    r = Math.max(r, d.r, ...(d.death ?? []).filter(x => x.kind === 'spawn').map(x => x.spread));
    for (const x of d.death ?? []) if (x.kind === 'spawn') foe(x.foe, seen);
  };
  for (const x of stage.foes) foe(x.def);
  for (const x of stage.props) { const p = content.battle.require('bprop', x.def).data; const hx = x.halfX ?? p.halfX; r = Math.max(r, hx, p.halfZ, p.move?.kind === 'sway' ? hx + p.move.amp : 0); }
  // Shot-changed gate cells are hittable bodies (half width of the cell, GATE_DEPTH deep).
  for (const row of stage.rows) for (const cell of row.cells) if (cell.shot) r = Math.max(r, (cell.x1 - cell.x0) / 2, GATE_DEPTH);
  return r;
}
/** Depth (z half-extent) of a shot-changed gate cell body. */
export const GATE_DEPTH = 0.3;
/** Required window.ahead for the allied loadout against a StageSpec (V1-04). Moving sources (body shot-tier variants,
 *  specials, hero) are measured from the squad; facilities are static, so their reach is measured from their own z
 *  relative to the squad z at admission (the squad only moves forward, so that is their largest lead).
 *  loadout: { weapon, specials: [bspecial id], hero?: bhero id, facilities: [{def, z}] }, squadZ: current squad z. */
export function requiredAhead(content, stage, loadout, squadZ = 0) {
  const reach = id => abilityReach(content.l2, id), def = (ns, id) => content.battle.require(ns, id).data;
  let need = Math.max(...weaponAbilities(def('bweapon', loadout.weapon)).map(reach));
  for (const k of loadout.specials) for (const a of specialAbilities(def('bspecial', k))) need = Math.max(need, reach(a));
  if (loadout.hero !== undefined) for (const k of kitVariants(def('bhero', loadout.hero))) {
    const lead = Math.max(0, heroDepthOffset(k.formation, SQUAD_R_CAP));
    for (const a of kitAbilities(k)) need = Math.max(need, lead + reach(a));
  }
  for (const k of loadout.supports ?? []) for (const a of kitVariants(def('bsupport', k)).flatMap(kitAbilities)) need = Math.max(need, reach(a));
  // Barricade / restore facilities have no L2 source (no ability): nothing of theirs reaches ahead (E05-C).
  for (const f of loadout.facilities) { const a = def('bfacility', f.def).ability; if (a !== undefined) need = Math.max(need, f.z - squadZ + reach(a)); }
  // A rider cast follows from the struck body, already inside the reach above: any catalog rider can be activated by
  // setMods, so its cast reach is added once (conservative, P2-7).
  let rider = 0;
  for (const m of content.battle.list('bmod')) for (const e of m.data.effects) if (e.kind === 'attack.rider') for (const r of e.ids) {
    const op = content.l2.require('l2effect', r).data.op;
    if (op.kind === 'cast') rider = Math.max(rider, reach(op.ability));
  }
  return need + rider + stageBodyReach(content, stage) + WINDOW_MARGIN;
}

/** Async assembly: compile then attach the P01 product identity of both catalogs (definitions included, SHA-256).
 *  createBattle/restoreBattle/step stay synchronous; they only compare this precomputed identity. */
export async function assembleBattleContent({ profile = 'product', l2, battle, affinity, descriptor }) {
  const content = compileBattleContent({ profile, l2, battle, affinity });
  const identity = Object.freeze({ l2: await productIdentity(content.l2, descriptor), battle: await productIdentity(content.battle, descriptor), affinity });
  return Object.freeze({ ...content, identity });
}

/** Piecewise-linear per-shot attack, flat outside the points. Nondecreasing by admission. */
export function shotAttackOf(weapon, n) {
  const a = weapon.shotAttack;
  if (n <= a[0].n) return a[0].value;
  for (let i = 1; i < a.length; i++) if (n <= a[i].n) return a[i - 1].value + (a[i].value - a[i - 1].value) * (n - a[i - 1].n) / (a[i].n - a[i - 1].n);
  return a.at(-1).value;
}
/** Shot-count tier index for N (old volleySize table by data). */
export function shotTierOf(weapon, n) {
  const t = weapon.shotTable;
  let i = 0;
  while (i + 1 < t.length && n >= t[i + 1].from) i++;
  return i;
}
/** BC role-slot admission for S2 (§6.14.1): replacing an ability with another of the same role must name `from`.
 *  roleOf: ability id -> role (or undefined). current: ability ids now; next: [{ability, from?}]. */
export function admitSwap(roleOf, current, next) {
  const keep = new Set(next.map(x => x.ability));
  const dropped = current.filter(a => !keep.has(a));
  for (const x of next) {
    if (current.includes(x.ability)) continue;
    const role = roleOf(x.ability);
    if (role === undefined) continue;
    const same = dropped.filter(a => roleOf(a) === role);
    if (same.length && x.from === undefined) throw new ValidationError('swap.' + x.ability, 'same role ' + role + ' replaced without from');
    if (x.from !== undefined && roleOf(x.from) !== role) throw new ValidationError('swap.' + x.ability, 'from must have the same role');
  }
  return true;
}
