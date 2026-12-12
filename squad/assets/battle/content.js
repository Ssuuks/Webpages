// CD-E04 BC — BattleContent assembly (CD-E03 §8.1, §6.15). Immutable output, no play state, no content-ID branches.
// Two catalogs: the L2 catalog (compileL2Catalog) and the battle domain catalog (compileCatalog, BATTLE_* versions).
// Body weapon shot-count variants are generated deterministically BEFORE L2 compile, so they are part of the L2
// contentHash/definitions (never created at run time). Identity = P01 productIdentity over both catalogs (async, here only).
// Not wired into the product (E07). Fixture content uses the product profile so identity is never bypassed.
import { compileCatalog, CatalogError } from '../catalog/compile.js';
import { ValidationError } from '../kernel/contracts.js';
import { productIdentity } from '../persistence/envelope.js';
import { compileL2Catalog, DEFENSE_TYPES, MAX_LENGTH } from './l2/contracts.js';
import { MAX_MAGNITUDE } from './l2/engine.js';
import { ROAD } from './geometry.js';

export const BATTLE_RULES_VERSION = 1;
export const BATTLE_SCHEMA_VERSION = 1;
/** Body shot-count tiers (CD-E03 §6.15-1): at most 12 tiers per profile, at most 12 shots per tier. */
export const MAX_SHOT_TIERS = 12;
export const MAX_SHOTS = 12;
/** Formation half-width cap (§6.15-3, V1-02): one engine constant for every run, not content data.
 *  It also satisfies the R <= ROAD/3 ceiling; bsquad has no cap field, so any other value is refused as an unknown key. */
export const SQUAD_R_CAP = 1.4;
if (!(SQUAD_R_CAP <= ROAD / 3)) throw new Error('SQUAD_R_CAP exceeds ROAD/3');
/** Product admission shape caps (§6.12-11, provisional): squad 3, boss 4, obstacle 4, normal foe 1. */
export const SHAPE_CAPS = Object.freeze({ squad: 3, boss: 4, prop: 4, foe: 1 });
export const LOSS_UNITS = Object.freeze(['hit', 'activation', 'own', 'inherit']);
export const THREATS = Object.freeze(['normal', 'heavy']);
export const TARGET_POLICIES = Object.freeze(['nearest', 'frontmost', 'highestHp']);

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
function semanticBoss(b, { fail }) {
  for (let i = 1; i < b.phases.length; i++) if (!(b.phases[i].below < b.phases[i - 1].below)) fail('phases.' + i + '.below', 'RANGE', 'phase thresholds strictly decrease');
}

/** Battle domain catalog schema (E04 minimal slice; E05/E06 extend with the full inventory). */
export const battleContracts = Object.freeze({
  schemas: {
    // Body weapon profile: template L2 ability + shot-count tiers (old volleySize table) + per-shot attack curve.
    bweapon: { fields: { template: str, role: str, aim: opt(enm(TARGET_POLICIES)), shotTable: arr(obj({ from: count1, shots: num({ count: true, min: 1, max: MAX_SHOTS }) }), 1, MAX_SHOT_TIERS),
      shotAttack: arr(obj({ n: count1, value: pos(MAX_MAGNITUDE) }), 1, 32) }, semantic: semanticWeapon },
    bsquad: { fields: { start: count1, nMax: count1, weapon: ref('bweapon'), label: str,
      death: obj({ minLoss: count1, frac: num({ probability: true }), chance: num({ probability: true }) }), escortMin: num({ count: true, min: 0 }) } },
    bfoe: { fields: { label: str, defense: enm(DEFENSE_TYPES), hp: pos(MAX_MAGNITUDE), r: pos(8), speed: pos(100), attack: pos(MAX_MAGNITUDE),
      contact: obj({ ability: str, reach: pos(8) }), abilities: opt(arr(str, 0, 4)) } },
    bprop: { fields: { label: str, defense: enm(DEFENSE_TYPES), hp: pos(MAX_MAGNITUDE), halfX: pos(8), halfZ: pos(8), attack: pos(MAX_MAGNITUDE),
      contact: opt(obj({ ability: str, reach: pos(8) })), death: opt(obj({ ability: str, attack: pos(MAX_MAGNITUDE), kind: str })) } },
    bboss: { fields: { label: str, defense: enm(DEFENSE_TYPES), hp: pos(MAX_MAGNITUDE), halfX: pos(8), depth: pos(8), attack: pos(MAX_MAGNITUDE),
      slots: arr(slotRow, 0, 8),
      phases: arr(obj({ below: num({ min: 0, max: 1 }), slots: arr(slotRow, 0, 8), defense: enm(DEFENSE_TYPES), depth: pos(8) }), 0, 8),
      patterns: arr(obj({ role: str, every: num({ min: 0.1, max: 600 }), warn: num({ min: 0, max: 60 }) }), 0, 8) }, semantic: semanticBoss },
    bspecial: { fields: { label: str, ability: str, role: str, policy: enm(['auto', 'targeted']), select: opt(enm(TARGET_POLICIES)), attackScale: pos(1000) } },
    bhero: { fields: { label: str, ability: str, chargeMax: pos(1e6), chargePerSec: pos(1e6), cost: pos(1e6), cd: pos(600) } },
    bfacility: { fields: { label: str, ability: str, select: enm(TARGET_POLICIES), attack: pos(MAX_MAGNITUDE) } },
    // Loss-unit policy owned by the root ability's domain definition (§7.1). Absent = {hit|inherit, normal}.
    bpolicy: { fields: { ability: str, lossUnit: enm(LOSS_UNITS), threat: enm(THREATS), cause: str } },
  },
});

const fail = (ns, id, field, msg) => { throw new CatalogError({ source: 'battle-content', namespace: ns, id, field }, 'CROSS_REF', msg); };

/** Deterministic variant id of a template for a shot count (generated, never hand-authored). */
export const variantId = (template, shots) => template + '~x' + shots;

function expandVariants(battle, l2Defs) {
  const byId = new Map(l2Defs.map(d => [d.id, d]));
  const out = [], seen = new Set();
  for (const w of battle.list('bweapon')) {
    const t = byId.get(w.data.template);
    if (!t || t.namespace !== 'l2ability') fail('bweapon', w.id, 'template', 'unknown L2 ability template ' + w.data.template);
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
  return out;
}

/** Synchronous compile + cross validation (no identity). Throws CatalogError/ValidationError. */
export function compileBattleContent({ profile, l2, battle, affinity }) {
  const b = compileCatalog({ schemaVersion: BATTLE_SCHEMA_VERSION, rulesVersion: BATTLE_RULES_VERSION, profile, definitions: battle }, battleContracts);
  const generated = expandVariants(b, l2);
  const c = compileL2Catalog({ profile, definitions: [...l2, ...generated] });
  c.require('l2affinity', affinity);
  const ab = (ns, id, field, v) => { if (!c.get('l2ability', v)) fail(ns, id, field, 'unknown L2 ability ' + v); return c.require('l2ability', v).data; };
  const roleTables = {};
  for (const w of b.list('bweapon')) roleTables[w.id] = Object.fromEntries(w.data.shotTable.map(r => [variantId(w.data.template, r.shots), w.data.role]));
  for (const f of b.list('bfoe')) {
    const ca = ab('bfoe', f.id, 'contact.ability', f.data.contact.ability);
    // §6.10: a detected contact must never be refused as out-of-range.
    if (!(ca.range.value >= f.data.contact.reach)) fail('bfoe', f.id, 'contact', 'contact ability range below contact reach');
    if (ca.targeting.mode !== 'target' || ca.delivery.kind !== 'instant') fail('bfoe', f.id, 'contact', 'contact ability is instant/target');
    for (const x of f.data.abilities ?? []) ab('bfoe', f.id, 'abilities', x);
    if (f.data.r > 0 && 2 * f.data.r > MAX_LENGTH) fail('bfoe', f.id, 'r', 'radius');
  }
  for (const p of b.list('bprop')) {
    if (p.data.contact) { const ca = ab('bprop', p.id, 'contact.ability', p.data.contact.ability); if (!(ca.range.value >= p.data.contact.reach)) fail('bprop', p.id, 'contact', 'contact ability range below contact reach'); }
    if (p.data.death) {
      const da = ab('bprop', p.id, 'death.ability', p.data.death.ability);
      // §6.13: event ability has no source-bound schedule, so the temporary source can be removed at once.
      if (da.burst.count !== 1 || (da.delivery.kind === 'area' && da.delivery.anchor !== 'fixed')) fail('bprop', p.id, 'death.ability', 'event ability must be burst 1 and fixed-anchor');
    }
  }
  for (const x of b.list('bboss')) {
    for (const s of [...x.data.slots, ...x.data.phases.flatMap(p => p.slots)]) ab('bboss', x.id, 'slots', s.ability);
    const roles = new Set(x.data.slots.map(s => s.role));
    for (const p of x.data.patterns) if (!roles.has(p.role) && !x.data.phases.some(ph => ph.slots.some(s => s.role === p.role))) fail('bboss', x.id, 'patterns', 'pattern role has no slot ' + p.role);
    // V1-05: a telegraph fixes one ground point at its start and draws the ability's circle there, so E04 admits only
    // pattern abilities whose judgement is exactly that point: point targeting, instant delivery, circle shape, one shot,
    // no chain. self/forward/target/projectile/area patterns are refused until E05 brings their telegraph contracts.
    const patRoles = new Set(x.data.patterns.map(p => p.role));
    for (const s of [...x.data.slots, ...x.data.phases.flatMap(p => p.slots)]) {
      if (!patRoles.has(s.role)) continue;
      const a = c.require('l2ability', s.ability).data;
      if (a.targeting.mode !== 'point' || a.delivery.kind !== 'instant' || a.shape.kind !== 'circle' || a.burst.count !== 1 || a.volley.count !== 1 || a.chain)
        fail('bboss', x.id, 'patterns', 'pattern ability must be point/instant/circle with one shot (E04 telegraph contract): ' + s.ability);
    }
  }
  for (const x of b.list('bspecial')) { ab('bspecial', x.id, 'ability', x.data.ability); if (x.data.policy === 'targeted' && !x.data.select) fail('bspecial', x.id, 'select', 'targeted special needs a policy'); }
  for (const x of b.list('bhero')) ab('bhero', x.id, 'ability', x.data.ability);
  for (const x of b.list('bfacility')) ab('bfacility', x.id, 'ability', x.data.ability);
  for (const x of b.list('bpolicy')) ab('bpolicy', x.id, 'ability', x.data.ability);
  const policies = {};
  for (const x of b.list('bpolicy')) { if (policies[x.data.ability]) fail('bpolicy', x.id, 'ability', 'one policy per ability'); policies[x.data.ability] = Object.freeze({ ...x.data }); }
  return Object.freeze({ profile, l2: c, battle: b, affinity, policies: Object.freeze(policies), roleTables: Object.freeze(roleTables) });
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
  for (const x of stage.foes) r = Math.max(r, content.battle.require('bfoe', x.def).data.r);
  for (const x of stage.props) { const d = content.battle.require('bprop', x.def).data; r = Math.max(r, d.halfX, d.halfZ); }
  return r;
}
/** Required window.ahead for the allied loadout against a StageSpec (V1-04). Moving sources (body shot-tier variants,
 *  specials, hero) are measured from the squad; facilities are static, so their reach is measured from their own z
 *  relative to the squad z at admission (the squad only moves forward, so that is their largest lead).
 *  loadout: { weapon, specials: [bspecial id], hero?: bhero id, facilities: [{def, z}] }, squadZ: current squad z. */
export function requiredAhead(content, stage, loadout, squadZ = 0) {
  const reach = id => abilityReach(content.l2, id), def = (ns, id) => content.battle.require(ns, id).data;
  const w = def('bweapon', loadout.weapon);
  let need = Math.max(...w.shotTable.map(r => reach(variantId(w.template, r.shots))));
  for (const k of loadout.specials) need = Math.max(need, reach(def('bspecial', k).ability));
  if (loadout.hero !== undefined) need = Math.max(need, reach(def('bhero', loadout.hero).ability));
  for (const f of loadout.facilities) need = Math.max(need, f.z - squadZ + reach(def('bfacility', f.def).ability));
  return need + stageBodyReach(content, stage) + WINDOW_MARGIN;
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
