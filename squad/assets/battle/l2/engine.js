// CD-E01 independent L2 combat judgement engine. Not wired into the product (core/B01~05 unchanged).
// One session = one plain serializable state + derived runtime caches. Synchronous, deterministic,
// no DOM, wall clock or ambient entropy. Content IDs are opaque: execution depends only on rule kinds and values.
import { DT, ValidationError, requireFinite, requireUint32 } from '../../kernel/contracts.js';
import { hash } from '../../kernel/hash.js';
import { createRng, chance } from '../../kernel/rng.js';
import { DEFENSE_TYPES, GUIDANCE, guidanceOf, L2_RULES_VERSION, L2_SCHEMA_VERSION, assertAffinityCoverage, workOf, laneProblem,
  MAX_SUBCIRCLES, MAX_SHAPE_CIRCLES, MAX_SHAPE_OFFSET, MAX_RIDERS } from './contracts.js';
import { rotate, unit, fanAngle, angleTo, inCircle, inLine, inCone, sweepCircle, createGrid, boundRadius, bodyHalfX, reach, near } from './geometry.js';

/** State 6 (CD-E04): S1 entity `sh`, S7 entity `pa` + state `hitSeq` + act `root`, S2/S3 slot `rd` + act `rd`. */
export const L2_STATE_VERSION = 7;
const EPS = 1e-9;
const COORD_LIMIT = 100000;
/** Admission bound for external magnitudes (aggregate attack D(N), hp). Safe-integer range, finite derived values. */
export const MAX_MAGNITUDE = 1e15;
/** Effective (status-modified) stats saturate here so every derived amount stays finite and JSON-exact. */
export const MAX_DERIVED = 1e18;
export const MAX_RATE = 1e3;
/** Safety valve: periodic applications per status instance per step (intervals are validated >= DT). */
const MAX_STATUS_TICKS_PER_STEP = 2;
const GATE_PRUNE_TICKS = 60;
/** Retired-ledger aggregates kept per distinct label; further labels fold into one overflow bucket (E02-09R). */
export const MAX_RETIRED_LABELS = 64;
/** Session-wide scheduled work: records reserved by activations (queued burst shots, live projectiles, compressed
 *  areas, plus shots not yet fired). An activation whose reservation would exceed it is refused ('saturated'), so
 *  pending work never grows without bound (E02-V3-01). Safety valve, not balance (stress peak ~2.4k). */
export const MAX_PENDING = 4096;
const MAX_LABEL_LENGTH = 64;
const own = Object.hasOwn;
const bad = (field, msg) => { throw new ValidationError(field, msg); };
const frac = v => v - Math.floor(v);

// ---------- catalog → immutable runtime plans (derived, never saved) ----------
function planEffect(d) {
  const x = d.data, op = { ...x.op };
  for (const k of Object.keys(op)) if (op[k] && typeof op[k] === 'object' && own(op[k], 'unit')) op[k] = op[k].value;
  return Object.freeze({
    id: d.id, trigger: x.trigger, to: x.to, op: Object.freeze(op), group: x.group ?? null,
    duration: x.duration?.value ?? null, interval: x.interval?.value ?? null,
    policy: x.stacking?.policy ?? null, max: x.stacking?.max ?? 1,
    when: x.when ?? null, chance: x.chance ?? null, hitTarget: x.hitTarget ?? null,
    targetLabels: x.targetLabels ? Object.freeze([...x.targetLabels]) : null,
    perActivation: x.limit?.perActivation ?? null, cooldown: x.limit?.targetCooldown?.value ?? null,
    keyed: x.interval !== undefined || (x.op.kind === 'stat' && x.group !== undefined), // instance per (effect, source)
  });
}
function planAbility(d, effects) {
  const x = d.data, flat = r => Object.freeze(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v && typeof v === 'object' && own(v, 'unit') ? v.value : v])));
  const delivery = flat(x.delivery), shape = flat(x.shape);
  const effs = x.effects.map(id => effects.get(id));
  const by = t => Object.freeze(effs.filter(e => e.trigger === t));
  return Object.freeze({
    id: d.id, attackType: x.attackType ?? null, coef: x.coefficient, damageLabels: new Map((x.damageLabels ?? []).map(x => [x.label, x.value])), period: x.period.value, range: x.range.value,
    autoTrigger: x.autoTrigger ?? 'onTarget',
    mode: x.targeting.mode, select: x.targeting.select ?? null, filter: x.filter, targetLabels: x.targetLabels ? Object.freeze([...x.targetLabels]) : null,
    volley: x.volley.count, spread: x.volley.spreadDeg, burst: x.burst.count, burstInterval: x.burst.interval.value, reaim: x.burst.reaim === true,
    lane: x.volley.lane ? Object.freeze({ ...x.volley.lane }) : null,
    delivery: Object.freeze({ ...delivery, pierce: delivery.pierce ? delivery.pierce.maxTargets : 1, retain: delivery.pierce ? delivery.pierce.retain : 1,
      homing: delivery.homing ? Object.freeze({ turn: delivery.homing.turnRateDeg * DT, lost: delivery.homing.onLost }) : null }),
    guidance: guidanceOf(x),
    chain: x.chain ? Object.freeze({ jumps: x.chain.jumps, range: x.chain.range.value, falloff: x.chain.falloff }) : null,
    shape,
    onActivation: by('activation'), onProjectile: by('projectile'), onHit: by('hit'), onKill: by('kill'),
    casts: Object.freeze(effs.filter(e => e.op.kind === 'cast').map(e => e.op.ability)),
    effectIds: Object.freeze([...x.effects]),
    work: workOf(x), // records reserved per activation (state.work), released as each record ends
  });
}
function buildPlans(catalog) {
  const effects = new Map(), abilities = new Map();
  for (const d of catalog.list('l2effect')) effects.set(d.id, planEffect(d));
  for (const d of catalog.list('l2ability')) {
    // S9 lane rule re-checked on every plan build (session create and restore), not only at compile.
    const why = Object.hasOwn(d.data.volley, 'lane') ? laneProblem(d.data) : null;
    if (why) bad('catalog.' + d.id + '.volley.lane', why[1]);
    abilities.set(d.id, planAbility(d, effects));
  }
  return { effects, abilities };
}
function affinityTable(catalog, id) {
  const d = catalog.require('l2affinity', id).data;
  return new Map(d.rows.map(r => [r.attack, Object.freeze({
    basePower: catalog.require('l2attack', r.attack).data.basePower ?? 1,
    ...Object.fromEntries(DEFENSE_TYPES.map(k => [k, r[k]])),
    labels: new Map((r.labels ?? []).map(x => [x.label, x.value]))
  })]));
}
function admitCatalog(catalog) {
  if (catalog.rulesVersion !== L2_RULES_VERSION || catalog.schemaVersion !== L2_SCHEMA_VERSION) bad('catalog.rulesVersion', 'L2 rules/schema version ' + L2_RULES_VERSION + ' required');
  assertAffinityCoverage(catalog);
}

// ---------- admission of external owner input ----------
const bounded = (v, max, f) => { nonneg(v, f); if (v > max) bad(f, 'exceeds admitted maximum ' + max); return v; };
const SPAWN_KEYS = ['targetMeta', 'label', 'team', 'defense', 'vitals', 'portAffinity', 'projectileThrough', 'hp', 'maxHp', 'x', 'z', 'r', 'circles', 'attack', 'attackSpeed', 'moveSpeed', 'killable', 'displaceable', 'hittable', 'guidance', 'abilities', 'reactions'];
const nonneg = (v, f) => { requireFinite(v, f); if (v < 0) bad(f, 'nonnegative required'); return v; };
const coord = (v, f) => { requireFinite(v, f); if (Math.abs(v) > COORD_LIMIT) bad(f, 'coordinate out of range'); return v; };
const bool = (v, f) => { if (typeof v !== 'boolean') bad(f, 'boolean required'); return v; };
const STAT_MAX = { attack: MAX_MAGNITUDE, attackSpeed: MAX_RATE, moveSpeed: MAX_RATE };
function admitStats(o, prefix) { for (const k of Object.keys(STAT_MAX)) if (own(o, k) || prefix === 'spawn.') bounded(o[k], STAT_MAX[k], prefix + k); }
/** S1 shape input: exactly one of {r} (single circle, sh = null) or {circles} (2..8 offset circles). */
function admitShape(o, prefix) {
  if (own(o, 'r') === own(o, 'circles')) bad(prefix + 'r', 'exactly one of r or circles required');
  if (own(o, 'r')) return { r: bounded(o.r, MAX_RATE, prefix + 'r'), sh: null };
  const c = o.circles;
  if (!Array.isArray(c) || c.length < 2 || c.length > MAX_SUBCIRCLES) bad(prefix + 'circles', '2..' + MAX_SUBCIRCLES + ' circles required');
  const sh = c.map((x, i) => {
    const f = prefix + 'circles.' + i;
    if (!x || typeof x !== 'object' || Object.keys(x).some(k => k !== 'x' && k !== 'z' && k !== 'r')) bad(f, 'x/z/r only');
    for (const k of ['x', 'z']) { requireFinite(x[k], f + '.' + k); if (Math.abs(x[k]) > MAX_SHAPE_OFFSET) bad(f + '.' + k, 'offset exceeds ' + MAX_SHAPE_OFFSET); }
    return { x: x.x, z: x.z, r: bounded(x.r, MAX_RATE, f + '.r') };
  });
  return { r: boundRadius(sh), sh };
}
/** Source guidance policy (product admission, e.g. squad guns 'none'): every reachable ability must be within it. */
function guidanceCheck(plans, guidance, prefix) {
  const allowed = GUIDANCE.indexOf(guidance);
  if (allowed < 0) bad(prefix + 'guidance', 'none|limited|full');
  return (ids, f) => {
    for (const id of ids) {
      const p = plans.abilities.get(id);
      if (p && [p, ...p.casts.map(c => plans.abilities.get(c))].some(x => GUIDANCE.indexOf(x.guidance) > allowed)) bad(f, 'ability guidance exceeds source policy ' + guidance);
    }
  };
}
/** S3 riders (CD-E03 §6.14.2): <= MAX_RIDERS effect ids, no duplicate, not one of the ability's own effects, trigger hit|kill,
 *  and the same filter/attackType/cast/guidance constraints the catalog applies to an ability's own effects. */
function admitRiders(list, p, plans, guided, f) {
  if (list === undefined) return [];
  if (!Array.isArray(list) || list.length > MAX_RIDERS) bad(f, '0..' + MAX_RIDERS + ' riders required');
  const seen = new Set();
  for (const [i, id] of list.entries()) {
    const fi = f + '.' + i, e = plans.effects.get(id);
    if (!e) bad(fi, 'unknown effect ' + id);
    if (seen.has(id)) bad(fi, 'duplicate rider');
    if (p.effectIds.includes(id)) bad(fi, 'rider repeats an ability effect');
    seen.add(id);
    if (e.trigger !== 'hit' && e.trigger !== 'kill') bad(fi, 'rider trigger hit|kill');
    const op = e.op;
    if (e.to === 'target' && e.trigger === 'hit') {
      const hostileOnly = (op.kind === 'hp' && op.mode === 'damage') || op.kind === 'execute' || op.kind === 'displace' || op.kind === 'cast';
      if (hostileOnly && p.filter !== 'hostile') bad(fi, 'rider targets hostile only');
      if (op.kind === 'hp' && op.mode === 'heal' && p.filter === 'hostile') bad(fi, 'heal rider cannot ride a hostile ability');
    }
    if (op.kind === 'hp' && op.mode === 'damage' && p.attackType === null) bad(fi, 'damage rider needs an ability attackType');
    if (op.kind === 'cast') guided([op.ability], fi);
  }
  return [...list];
}
/** Slots + reactions admission shared by spawn and S2 setAbilities. `from` only for setAbilities. */
function admitSlots(abilities, reactions, plans, guided, prefix, allowFrom) {
  if (!Array.isArray(abilities) || !Array.isArray(reactions)) bad(prefix + 'abilities', 'arrays required');
  const seen = new Set();
  const slots = abilities.map((a, i) => {
    const f = prefix + 'abilities.' + i;
    if (!a || Object.keys(a).some(k => k !== 'ability' && k !== 'auto' && k !== 'riders' && k !== 'attack' && k !== 'recoveryPower' && !(allowFrom && k === 'from'))) bad(f, allowFrom ? 'ability/auto/from/riders/attack only' : 'ability/auto/riders/attack only');
    const p = plans.abilities.get(a.ability);
    if (!p) bad(f, 'unknown ability ' + a.ability);
    if (seen.has(a.ability)) bad(f, 'duplicate ability slot');
    guided([a.ability], f);
    seen.add(a.ability);
    // Explicit recovery power belongs only to a single immediate friendly unit-based heal, never a damage slot.
    if(a.recoveryPower!==undefined){
      const e=p.onHit[0];
      if(a.attack!==undefined||p.filter!=='friendly'||p.delivery.kind!=='instant'||p.burst!==1||p.volley!==1||p.chain||p.effectIds.length!==1||p.onHit.length!==1||e.to!=='target'||e.op.kind!=='hp'||e.op.mode!=='heal'||e.op.basis!=='unit')bad(f+'.recoveryPower','requires a recovery-only slot');
      bounded(a.recoveryPower,MAX_MAGNITUDE,f+'.recoveryPower');
    }
    return { ab: a.ability, auto: bool(a.auto, f + '.auto'), next: 0, ...(a.attack === undefined ? {} : { atk: bounded(a.attack, MAX_MAGNITUDE, f + '.attack') }), ...(a.recoveryPower===undefined?{}:{heal:a.recoveryPower}), rd: admitRiders(a.riders, p, plans, guided, f + '.riders'), from: a.from };
  });
  const reacts = reactions.map((a, i) => {
    if (!a || Object.keys(a).some(k => k !== 'on' && k !== 'ability')) bad(prefix + 'reactions.' + i, 'on/ability only');
    if (a.on !== 'struck' && a.on !== 'contact') bad(prefix + 'reactions.' + i, 'struck|contact');
    const p = plans.abilities.get(a.ability);
    if (!p) bad(prefix + 'reactions.' + i, 'unknown ability ' + a.ability);
    if (p.mode !== 'target' && p.mode !== 'self') bad(prefix + 'reactions.' + i, 'reaction ability must be target or self mode');
    guided([a.ability], prefix + 'reactions.' + i);
    return { on: a.on, ab: a.ability };
  });
  return { slots, reactions: reacts };
}
/** Static owner-supplied metadata; defense is intentionally read live from the entity. */
function admitTargetMeta(meta, field) {
  if (meta === undefined) return;
  if (!meta || typeof meta !== 'object' || Array.isArray(meta) || Object.keys(meta).some(k => !['definitionId', 'tags', 'tier'].includes(k))) bad(field, 'invalid target metadata');
  const valid = v => typeof v === 'string' && v.length > 0 && v.length <= 128;
  if (!valid(meta.definitionId)) bad(field + '.definitionId', 'nonempty definition id required');
  if (meta.tags !== undefined && (!Array.isArray(meta.tags) || meta.tags.length > 32 || meta.tags.some(x => !valid(x)) || new Set(meta.tags).size !== meta.tags.length)) bad(field + '.tags', 'unique string tags');
  if (meta.tier !== undefined && (!Number.isInteger(meta.tier) || meta.tier < 1 || meta.tier > 5)) bad(field + '.tier', 'integer 1..5');
}
function admitSpawn(spec, plans) {
  if (!spec || typeof spec !== 'object') bad('spawn', 'object required');
  for (const k of Object.keys(spec)) if (!SPAWN_KEYS.includes(k)) bad('spawn.' + k, 'unknown field');
  if (typeof spec.label !== 'string' || !spec.label || spec.label.length > MAX_LABEL_LENGTH) bad('spawn.label', 'opaque nonempty label (<= 64 chars) required');
  admitTargetMeta(spec.targetMeta, 'spawn.targetMeta');
  const guided = guidanceCheck(plans, spec.guidance, 'spawn.');
  if (spec.team !== 'ally' && spec.team !== 'enemy') bad('spawn.team', 'ally|enemy');
  if (!DEFENSE_TYPES.includes(spec.defense)) bad('spawn.defense', 'unknown defense type');
  if (spec.vitals === 'hp') {
    if (own(spec, 'portAffinity')) bad('spawn.portAffinity', 'hp vitals take the L2 affinity; portAffinity is port-only (S7)');
    bounded(spec.maxHp, MAX_MAGNITUDE, 'spawn.maxHp'); bounded(spec.hp, MAX_MAGNITUDE, 'spawn.hp');
    if (!(spec.maxHp > 0) || !(spec.hp > 0) || spec.hp > spec.maxHp) bad('spawn.hp', '0 < hp <= maxHp required');
  } else if (spec.vitals === 'port') {
    if (own(spec, 'hp') || own(spec, 'maxHp')) bad('spawn.hp', 'port vitals are owned outside L2');
    if (spec.portAffinity !== 'none' && spec.portAffinity !== 'l2') bad('spawn.portAffinity', 'port vitals require portAffinity none|l2 (S7)');
  } else bad('spawn.vitals', 'hp|port');
  if (own(spec, 'projectileThrough')) {
    bool(spec.projectileThrough, 'spawn.projectileThrough');
    if (spec.vitals !== 'port') bad('spawn.projectileThrough', 'port-only contact policy');
  }
  coord(spec.x, 'spawn.x'); coord(spec.z, 'spawn.z');
  const shape = admitShape(spec, 'spawn.');
  admitStats(spec, 'spawn.');
  for (const k of ['killable', 'displaceable', 'hittable']) bool(spec[k], 'spawn.' + k);
  const { slots, reactions } = admitSlots(spec.abilities, spec.reactions, plans, guided, 'spawn.', false);
  for (const sl of slots) delete sl.from;
  return { slots, reactions, shape };
}

// ---------- session ----------
export function createL2Session({ catalog, affinity, seed }) {
  requireUint32(seed, 'seed');
  admitCatalog(catalog);
  const plans = buildPlans(catalog);
  affinityTable(catalog, affinity);
  const state = {
    v: L2_STATE_VERSION, rulesVersion: catalog.rulesVersion, schemaVersion: catalog.schemaVersion, catalogHash: catalog.contentHash,
    affinity, tick: 0, t: 0, rs: createRng(seed).rs, nextId: 1, seq: 0, hitSeq: 0,
    entities: [], projectiles: [], queue: [], acts: {}, work: 0, gates: {}, ledger: {}, retired: [], retiredOther: null,
  };
  return runtime(catalog, plans, state);
}
/** 저장한 전투 엔진 상태를 카탈로그와 맞는지 검사한 뒤 되살린다. */
export function restoreL2Session({ catalog, snapshot }) {
  if (!snapshot || snapshot.v !== L2_STATE_VERSION) bad('snapshot.v', 'unsupported L2 state version');
  if (snapshot.catalogHash !== catalog.contentHash || snapshot.rulesVersion !== catalog.rulesVersion || snapshot.schemaVersion !== catalog.schemaVersion)
    bad('snapshot.catalogHash', 'catalog/rules mismatch; checkpoint not restorable');
  admitCatalog(catalog);
  assertFinite(snapshot, 'snapshot');
  const state = JSON.parse(JSON.stringify(snapshot));
  requireUint32(state.rs, 'snapshot.rs');
  const plans = buildPlans(catalog);
  affinityTable(catalog, state.affinity);
  if (!Number.isSafeInteger(state.hitSeq) || state.hitSeq < 0) bad('snapshot.hitSeq', 'nonnegative counter required');
  let shapeTotal = 0;
  for (const e of state.entities) {
    // State 6 entity fields re-admitted with the spawn rules: shape (S1), port affinity (S7), slots/riders (S2/S3).
    const f = 'snapshot.entity.' + e.id;
    const shape = admitShape(e.sh === null ? { r: e.r } : { circles: e.sh }, f + '.');
    if (e.sh !== null) { shapeTotal += e.sh.length; if (Math.abs(shape.r - e.r) > 1e-9) bad(f + '.r', 'bounding radius does not match the stored shape'); }
    if (e.vitals === 'port' ? e.pa !== 'none' && e.pa !== 'l2' : e.pa !== null) bad(f + '.pa', 'port affinity none|l2 for port, null for hp');
    if (own(e, 'projectileThrough') && (e.projectileThrough !== true || e.vitals !== 'port')) bad(f + '.projectileThrough', 'true on port only');
    if (!DEFENSE_TYPES.includes(e.defense)) bad(f + '.defense', 'unknown defense type');
    admitTargetMeta(e.targetMeta, f + '.targetMeta');
    const guided = guidanceCheck(plans, e.guidance, f + '.');
    admitSlots(e.slots.map(x => ({ ability: x.ab, auto: x.auto, riders: x.rd, attack: x.atk, recoveryPower:x.heal })), e.reactions.map(r => ({ on: r.on, ability: r.ab })), plans, guided, f + '.', false);
    for (const s of e.st) if (!plans.effects.has(s.e)) bad('snapshot.status', 'unknown effect ' + s.e);
  }
  if (shapeTotal > MAX_SHAPE_CIRCLES) bad('snapshot.shape', 'shape budget exceeded');
  for (const a of Object.values(state.acts)) {
    const p = plans.abilities.get(a.ab);
    if (!p) bad('snapshot.act', 'unknown ability ' + a.ab);
    if (!Number.isSafeInteger(a.root) || a.root < 1) bad('snapshot.act.root', 'root act id required');
    admitRiders(a.rd, p, plans, () => {}, 'snapshot.act.' + a.id + '.rd');
  }
  return runtime(catalog, plans, state);
}

/** Reject any non-finite number before it can be silently coerced by JSON (E02-07). */
function assertFinite(v, path = 'state') {
  if (typeof v === 'number') { if (!Number.isFinite(v)) bad(path, 'non-finite value'); return; }
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) assertFinite(x, path + '.' + k);
}
function canonical(v) {
  if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}';
  return JSON.stringify(v);
}

function runtime(catalog, plans, state) {
  const AFF = affinityTable(catalog, state.affinity);
  const index = new Map(state.entities.map(e => [e.id, e]));
  const grid = createGrid(4);
  let gridList = [], gridDirty = true, events = [];
  const emit = ev => { ev.tick = state.tick; events.push(ev); };
  const facing = e => (e.team === 'ally' ? 1 : -1);
  const plan = id => plans.abilities.get(id);
  const effect = id => plans.effects.get(id);
  // S3: execution plan of (ability, riders) = ability effects then rider effects in slot order. Derived cache, never saved.
  const riderPlans = new Map();
  function planWith(abId, rd) {
    const p = plan(abId);
    if (!rd || !rd.length) return p;
    const key = abId + '|' + rd.join('|');
    let x = riderPlans.get(key);
    if (!x) {
      const rs = rd.map(effect);
      x = Object.freeze({ ...p, onHit: Object.freeze([...p.onHit, ...rs.filter(f => f.trigger === 'hit')]), onKill: Object.freeze([...p.onKill, ...rs.filter(f => f.trigger === 'kill')]) });
      riderPlans.set(key, x);
    }
    return x;
  }
  const actPlan = act => planWith(act.ab, act.rd);
  /** S7 provenance carried by hit/damage/heal/port/kill events; status ticks carry nulls. */
  const prov = ctx => ({ act: ctx.act ? ctx.act.id : null, root: ctx.act ? ctx.act.root : null, hitId: ctx.hitId ?? null });
  function shapeLoad(except) { let n = 0; for (const e of state.entities) if (e.sh !== null && e !== except) n += e.sh.length; return n; }

  function ensureGrid() {
    if (!gridDirty) return;
    grid.clear(); gridList = [];
    for (const e of state.entities) if (e.alive && e.hittable) {
      grid.insert(gridList.length, Math.min(e.x, e.px) - e.r, Math.min(e.z, e.pz) - e.r, Math.max(e.x, e.px) + e.r, Math.max(e.z, e.pz) + e.r);
      gridList.push(e);
    }
    gridDirty = false;
  }
  function candidates(minX, minZ, maxX, maxZ) { ensureGrid(); return grid.query(minX, minZ, maxX, maxZ).map(i => gridList[i]); }

  function stats(e, baseAttack = e.base.attack) {
    let attack = baseAttack, attackSpeed = e.base.attackSpeed, moveSpeed = e.base.moveSpeed, canMove = true, canAttack = true;
    // Saturate after every factor (E02-07R): never Infinity, so a later 0 factor yields 0, not NaN.
    const mul = (v, m) => Math.min(v * m, MAX_DERIVED);
    for (const s of e.st) {
      const f = effect(s.e), op = f.op;
      if (op.kind === 'stat') {
        if (s.g !== null && strongest(e, s) !== s) continue; // grouped: only the strongest per (group, stat)
        const m = statFactor(f, s);
        if (op.stat === 'attack') attack = mul(attack, m); else if (op.stat === 'attackSpeed') attackSpeed = mul(attackSpeed, m); else moveSpeed = mul(moveSpeed, m);
      } else if (op.kind === 'restrict') { if (op.move) canMove = false; if (op.attack) canAttack = false; }
    }
    if (!canMove) moveSpeed = 0;
    attack = Math.min(attack, MAX_DERIVED); attackSpeed = Math.min(attackSpeed, MAX_DERIVED); moveSpeed = Math.min(moveSpeed, MAX_DERIVED);
    return { attack, attackSpeed, moveSpeed, canMove, canAttack: canAttack && attackSpeed > 0 };
  }
  function statFactor(f, s) { return Math.max(0, 1 + (f.op.multiplier - 1) * s.stacks); }
  /** Strength of a grouped instance: DPS for periodic hp; distance from 1 (|ln factor|) for stats (0 factor = strongest). */
  function strength(s) {
    const f = effect(s.e);
    if (f.op.kind === 'hp') return s.amt / f.interval;
    const m = statFactor(f, s);
    return m === 0 ? Infinity : Math.abs(Math.log(m));
  }
  /** Same group (and, for stats, same stat): strongest instance active at time `at` applies; ties go to the earlier
   *  instance. An instance already past its end never suppresses another (E02-V3-02). */
  function strongest(e, ref, at = state.t) {
    const rf = effect(ref.e);
    let best = null, bestV = -1;
    for (const x of e.st) {
      if (x.g !== ref.g || x.until < at - EPS) continue;
      const xf = effect(x.e);
      if (xf.op.kind !== rf.op.kind || (rf.op.kind === 'stat' && xf.op.stat !== rf.op.stat)) continue;
      const v = strength(x);
      if (v > bestV || (v === bestV && x.seq < best.seq)) { best = x; bestV = v; }
    }
    return best;
  }
  /** Effective activation period: data period / attack speed, never below one step (one activation per tick). */
  function periodOf(p, st) { return Math.max(p.period / st.attackSpeed, DT); }
  function totals() { return { activations: 0, shots: 0, hits: 0, damage: 0, healing: 0, kills: 0, portDamage: 0, portHealing: 0, statusDamage: 0 }; }
  function eligible(team, srcId, p, e) {
    if (!e || !e.alive || !e.hittable || (p.targetLabels && !p.targetLabels.includes(e.label))) return false;
    return p.filter === 'hostile' ? e.team !== team : p.filter === 'friendly' ? e.team === team : e.id === srcId;
  }
  function ledgerOf(id) { return state.ledger[id]; }
  function credit(src, ab, field, amount) {
    const l = ledgerOf(src); if (!l) return;
    l[field] += amount;
    if (ab) { const b = l.byAbility[ab] ??= { activations: 0, hits: 0, damage: 0, healing: 0, kills: 0, portDamage: 0, portHealing: 0 }; if (own(b, field)) b[field] += amount; }
  }

  // ----- common hp change: damage/heal semantics, no revive, single kill -----
  function changeHp(rec, mode, amount, ctx, cause) {
    if (!(amount > 0)) return 0;
    if (rec.vitals === 'port') {
      if (!rec.alive) return 0;
      credit(ctx.src, ctx.ab, mode === 'damage' ? 'portDamage' : 'portHealing', amount);
      emit({ type: 'port', mode, tgt: rec.id, src: ctx.src, ab: ctx.ab, amount, cause, ...prov(ctx) });
      return amount;
    }
    if (!rec.alive) return 0;
    if (mode === 'heal') {
      const applied = Math.min(rec.maxHp - rec.hp, amount);
      if (applied <= 0) return 0;
      rec.hp += applied; credit(ctx.src, ctx.ab, 'healing', applied);
      emit({ type: 'heal', tgt: rec.id, src: ctx.src, ab: ctx.ab, amount: applied, cause, ...prov(ctx) });
      return applied;
    }
    const applied = Math.min(rec.hp, amount);
    rec.hp -= applied; credit(ctx.src, ctx.ab, 'damage', applied);
    if (cause === 'status') credit(ctx.src, null, 'statusDamage', applied);
    emit({ type: 'damage', tgt: rec.id, src: ctx.src, ab: ctx.ab, amount: applied, raw: amount, cause, ...prov(ctx) });
    if (rec.hp <= 0) kill(rec, ctx, cause);
    return applied;
  }
  function kill(rec, ctx, cause) {
    rec.hp = 0; rec.alive = false; rec.st.length = 0; gridDirty = true;
    credit(ctx.src, ctx.ab, 'kills', 1);
    emit({ type: 'kill', tgt: rec.id, src: ctx.src, ab: ctx.ab, cause, x: rec.x, z: rec.z, ...prov(ctx) });
    // Kill triggers: direct pipeline only (depth 0), apply to a living source, never cascade.
    if (ctx.depth === 0 && ctx.plan && ctx.plan.onKill.length) {
      const src = index.get(ctx.src);
      for (const f of ctx.plan.onKill) {
        if (f.op.kind === 'cast') applyEffect({ ...ctx, depth: 1, hitTarget: rec }, f, rec);
        else if (src && src.alive) applyEffect({ ...ctx, depth: 1, hitTarget: rec }, f, src);
      }
    }
  }

  // ----- effects -----
  function evalCond(c, rec) {
    switch (c.kind) {
      case 'always': return true;
      case 'not': return !evalCond(c.child, rec);
      case 'all': return c.children.every(x => evalCond(x, rec));
      case 'any': return c.children.some(x => evalCond(x, rec));
      case 'fact':
        if (c.fact.kind === 'restricted') { const s = stats(rec); return !s.canMove || !s.canAttack; }
        if (c.fact.kind === 'has-effect') return rec.st.some(s => s.e === c.fact.effect);
        break;
      case 'compare':
        if (c.metric.kind === 'hp-ratio') {
          if (rec.vitals !== 'hp') return false; // port vitals have no L2 ratio: fail closed
          const v = rec.hp / rec.maxHp, w = c.value;
          return c.op === 'eq' ? v === w : c.op === 'ne' ? v !== w : c.op === 'lt' ? v < w : c.op === 'lte' ? v <= w : c.op === 'gt' ? v > w : v >= w;
        }
        break;
    }
    throw new ValidationError('when', 'unsupported condition'); // unreachable after catalog validation
  }
  function amountOf(f, ctx, rec) { const b = f.op.basis; return (b === 'unit' ? ctx.amount : b === 'attack' ? ctx.atk : b === 'maxHp' && rec ? rec.maxHp ?? 0 : 1) * f.op.factor; }
  function hitTargetMatches(filter, e) {
    if (!filter) return true;
    if (!e) return false;
    const m = e.targetMeta;
    return (!filter.labels || filter.labels.includes(e.label)) && (!filter.defenses || filter.defenses.includes(e.defense))
      && (!filter.definitionIds || filter.definitionIds.includes(m?.definitionId)) && (!filter.tiers || filter.tiers.includes(m?.tier))
      && (!filter.tags || filter.tags.some(t => m?.tags?.includes(t)))
      && (!filter.any || filter.any.some(alternative => hitTargetMatches(alternative, e)));
  }
  function applyEffect(ctx, f, rec) {
    if (!rec || (!rec.alive && f.op.kind !== 'cast')) return false; // cast uses a (possibly killed) target as origin
    if (f.targetLabels && !f.targetLabels.includes(rec.label)) return false;
    if (!hitTargetMatches(f.hitTarget, ctx.hitTarget)) return false;
    const gate = f.cooldown !== null ? 'e|' + f.id + '|' + rec.id : null;
    if (gate && (state.gates[gate] ?? -1) > state.t + EPS) return false;
    if (f.when && !evalCond(f.when, rec)) return false;
    if (f.perActivation !== null) {
      if (!ctx.act) return false;
      const c = ctx.act.cnt[f.id] ?? 0;
      if (c >= f.perActivation) return false;
      ctx.act.cnt[f.id] = c + 1; // attempts, consumed before the chance roll
    }
    if (f.chance !== null && !chance(state, f.chance)) return false;
    const op = f.op;
    switch (op.kind) {
      case 'hp': {
        let v = amountOf(f, ctx, rec);
        // S7: a port body spawned with portAffinity 'none' takes the pre-affinity value everywhere (direct, DoT snapshot,
        // strongest/refresh, events, ledger). hp bodies (pa null) and 'l2' ports keep the #297 affinity arithmetic.
        if (op.mode === 'damage' && rec.pa !== 'none') {
          const row = AFF.get(ctx.at);
          v *= plan(ctx.ab).damageLabels.get(rec.label) ?? 1;
          v *= row.basePower * (row.labels.get(rec.label) ?? row[rec.defense]);
        }
        if (f.duration !== null) addStatus(rec, f, ctx, v); else changeHp(rec, op.mode, v, ctx, 'hit');
        break;
      }
      case 'stat': case 'restrict': addStatus(rec, f, ctx, 0); break;
      case 'displace': {
        if (!rec.displaceable) break;
        const rx = rec.x - ctx.ox, rz = rec.z - ctx.oz;
        const [ux, uz] = unit(rx, rz, ctx.dx, ctx.dz);
        // Pull is relative to the actual hit/area origin, never past its center.
        const pull = op.direction === 'pull', dist = pull ? Math.hypot(rx, rz) : op.distance;
        if (pull && dist <= EPS) break;
        const delta = pull ? -Math.min(dist, op.distance) : op.distance;
        rec.x = rec.px = Math.max(-COORD_LIMIT, Math.min(COORD_LIMIT, rec.x + ux * delta));
        rec.z = rec.pz = Math.max(-COORD_LIMIT, Math.min(COORD_LIMIT, rec.z + uz * delta)); gridDirty = true;
        emit({ type: 'displace', tgt: rec.id, src: ctx.src, ab: ctx.ab, x: rec.x, z: rec.z });
        break;
      }
      case 'execute':
        if (rec.killable && rec.vitals === 'hp') changeHp(rec, 'damage', rec.hp, ctx, 'execute');
        break;
      case 'cast': followUp(ctx, plan(op.ability), rec); break;
    }
    if (gate) state.gates[gate] = state.t + f.cooldown;
    return true;
  }
  // Keyed instances (periodic hp, grouped stat) are per (effect, source): a later or weaker application never
  // overwrites another source's instance. Within one group only the strongest instance applies (ties: earlier);
  // different groups add/multiply. Instances expire independently, so a suppressed one resumes.
  // Ungrouped stat/restrict keep one instance per effect with refresh/stack/ignore.
  // Refresh never shortens a running instance; the snapshot amount and its source/ability attribution change
  // only when the new application is stronger (E02-03R).
  function addStatus(rec, f, ctx, amt) {
    const s = rec.st.find(x => x.e === f.id && (!f.keyed || x.src === ctx.src));
    const until = state.t + f.duration;
    if (s) {
      if (f.policy === 'ignore') return;
      if (f.policy === 'stack') s.stacks = Math.min(f.max, s.stacks + 1);
      s.until = Math.max(s.until, until);
      if (f.interval !== null) { if (amt > s.amt) { s.amt = amt; s.ab = ctx.ab; s.at = ctx.at; } }
      else { s.src = ctx.src; s.ab = ctx.ab; s.at = ctx.at; }
      emit({ type: 'status', op: f.policy, tgt: rec.id, src: ctx.src, effect: f.id, stacks: s.stacks });
    } else {
      rec.st.push({ e: f.id, g: f.group, src: ctx.src, ab: ctx.ab, at: ctx.at, amt, stacks: 1, until, next: f.interval !== null ? state.t + f.interval : null, seq: state.seq++ });
      emit({ type: 'status', op: 'apply', tgt: rec.id, src: ctx.src, effect: f.id, stacks: 1 });
    }
    if (!stats(rec).canAttack) haltActsOf(rec.id); // a restriction between scheduled shots/pulses still stops source-bound output
  }
  /** Source lost the ability to attack (stun, 0 attack speed, death, removal): its pending source-bound output stops for good. */
  // Only scheduled source-bound items (burst shots, source-anchored pulses) can be halted; scan the queue, not all acts.
  // Halting is permanent: the halted acts' queued burst shots and source-bound pulses are dropped from the queue at
  // once and their reserved work is returned exactly once (E02-V5-01). Fired projectiles and fixed areas stay.
  // Items already taken out of the queue for this tick's processing are released by their own halt path.
  function haltActs(ids) {
    if (!ids.size) return;
    const freed = new Map();
    state.queue = state.queue.filter(q => {
      if (!ids.has(q.act) || (q.kind === 'pulse' && q.fixed)) return true;
      const p = plan(state.acts[q.act].ab);
      state.work -= q.kind === 'shot' ? 1 + (p.delivery.kind === 'instant' ? 0 : p.volley) : 1;
      freed.set(q.act, (freed.get(q.act) ?? 0) + 1);
      return false;
    });
    for (const [id, n] of freed) { const a = state.acts[id]; for (let i = 0; i < n; i++) release(a); }
  }
  function haltAct(act) { if (act.halt) return; act.halt = true; haltActs(new Set([act.id])); }
  function haltActsOf(id) {
    const ids = new Set();
    for (const q of state.queue) { const a = state.acts[q.act]; if (a.src === id && !a.halt) { a.halt = true; ids.add(a.id); } }
    haltActs(ids);
  }
  function haltSweep() {
    if (!state.queue.length) return;
    const lost = new Map(), ids = new Set();
    for (const q of state.queue) {
      const a = state.acts[q.act];
      if (a.halt || (q.kind === 'pulse' && q.fixed)) continue;
      if (!lost.has(a.src)) { const e = index.get(a.src); lost.set(a.src, !e || !e.alive || !stats(e).canAttack); }
      if (lost.get(a.src)) { a.halt = true; ids.add(a.id); }
    }
    haltActs(ids);
  }
  function tickStatuses() {
    for (const e of state.entities) {
      if (!e.alive || !e.st.length) continue;
      for (let i = 0; i < e.st.length && e.alive; i++) {
        const s = e.st[i], f = effect(s.e);
        for (let n = 0; n < MAX_STATUS_TICKS_PER_STEP && e.alive && s.next !== null && s.next <= s.until + EPS && s.next <= state.t + EPS; n++) {
          const at = s.next, next = at + f.interval;
          if (!(next > at)) bad('status.interval', 'no time progress'); // unreachable: interval >= DT
          s.next = next;
          if (strongest(e, s, at) === s) changeHp(e, f.op.mode, s.amt * s.stacks, { src: s.src, ab: s.ab, at: s.at, act: null, plan: null, depth: 1 }, 'status');
        }
      }
      if (!e.alive) continue;
      const keep = [];
      for (const s of e.st) {
        if (s.until > state.t + EPS) keep.push(s);
        else emit({ type: 'status', op: 'expire', tgt: e.id, effect: s.e, src: s.src });
      }
      if (keep.length !== e.st.length) e.st = keep;
    }
  }

  // ----- activation → shots → delivery → hit -----
  function release(act) { if (--act.live === 0) delete state.acts[act.id]; }
  /** One activation per (source, ability) per tick, shared by auto, manual and reaction paths (E02-08R). */
  const firedNow = (e, ab) => e.fired[ab] === state.tick;
  const markFired = (e, ab) => { e.fired[ab] = state.tick; };
  /** Reserve the activation's scheduled work; refuse when the session-wide pending bound would be exceeded. */
  function saturated(src, p) {
    if (state.work + p.work <= MAX_PENDING) return false;
    emit({ type: 'saturated', src: src.id, ab: p.id });
    return true;
  }
  // S1 (§6.12-6): single circle keeps the original expressions bit for bit; multi-circle uses reach/near.
  function inRange(src, p, e) { return e.sh === null ? Math.hypot(e.x - src.x, e.z - src.z) <= p.range + e.r : reach(src.x, src.z, e.x, e.z, e.r, e.sh) <= p.range; }
  const nearOf = (ox, oz, e, q = e) => (e.sh === null ? Math.hypot(q.x - ox, q.z - oz) : near(ox, oz, q.x, q.z, e.sh));
  /** Any sub-circle of entity e (at position q) satisfies test(circle). Single circle: test(q) itself. */
  function anyCircle(e, q, test) {
    if (e.sh === null) return test(q);
    for (const c of e.sh) if (test({ x: q.x + c.x, z: q.z + c.z, r: c.r })) return true;
    return false;
  }
  function autoAim(src, p, lead) {
    // Continuous forward projectiles do not depend on an eligible target; collision still resolves normally.
    if (p.autoTrigger === 'continuous') return {};
    const R = p.range, fz = facing(src);
    const frontOnly = lead?.frontOnly === true && p.mode === 'point' && p.id === lead.ability;
    // Aiming only reads candidates; no nested grid query before iteration ends.
    ensureGrid();
    const ids = grid.query(src.x - R, src.z - R, src.x + R, src.z + R);
    let best = null, bestKey = null;
    for (const ix of ids) {
      const e=gridList[ix];
      if (!eligible(src.team, src.id, p, e) || !inRange(src, p, e)) continue;
      const forward = (e.z - src.z) * fz;
      if ((p.mode === 'forward' && forward < 0) || (frontOnly && forward <= 0)) continue;
      // A forward instant cone must be able to hit now, not just have a body
      // somewhere inside its radial range. Otherwise an empty swing burns
      // its whole period just before a real target enters the arc.
      if (p.mode === 'forward' && p.delivery.kind === 'instant' && p.shape.kind === 'cone' &&
          !anyCircle(e, e, c => inCone(src.x, src.z, 0, fz, p.shape.radius, p.shape.angleDeg, c))) continue;
      if (p.select === 'mostInjured' && (e.vitals !== 'hp' || e.hp >= e.maxHp)) continue;
      // Untargeted slots need only proof that an eligible body is present;
      // the selected id/position never becomes part of this activation.
      if (p.mode !== 'target' && p.mode !== 'point') return {};
      const dist = nearOf(src.x, src.z, e);
      let key;
      if (p.select === 'mostInjured') key = [e.hp / e.maxHp, dist, e.id];
      else key = [dist, e.id];
      if (!best || key[0] < bestKey[0] || (key[0] === bestKey[0] && (key[1] < bestKey[1] || (key[1] === bestKey[1] && key[2] < bestKey[2])))) { best = e; bestKey = key; }
    }
    if (!best) return null;
    if (p.mode === 'target') return { targetId: best.id };
    if (p.mode === 'point') {
      // Optional per-run lead uses the full warning time and is committed once.
      const predicts = best.id === lead?.id && p.id === lead.ability &&
        p.delivery.kind === 'area' && p.delivery.anchor === 'fixed' && lead.vz > 0;
      if (predicts) {
        let z = best.z + lead.vz * p.delivery.delay;
        if (frontOnly && (z - src.z) * fz < 0) z = src.z;
        return {x:best.x,z,scale:lead.scale};
      }
      return {x:best.x,z:best.z};
    }
    return {};
  }
  function activate(src, p, aim, depth, rd = [], slotAttack, recoveryPower) {
    const st = stats(src, slotAttack), fz = facing(src);
    let dx = 0, dz = fz, px = src.x, pz = src.z, tgt = null;
    if (p.mode === 'target') { const e = index.get(aim.targetId); tgt = e.id; px = e.x; pz = e.z; [dx, dz] = unit(px - src.x, pz - src.z, 0, fz); }
    else if (p.mode === 'point') { px = aim.x; pz = aim.z; [dx, dz] = unit(px - src.x, pz - src.z, 0, fz); }
    const unitAmount = (recoveryPower===undefined?st.attack:stats(src,recoveryPower).attack) * p.coef * (aim.scale ?? 1); // per projectile / pulse / instant application; never divided by shot count
    if (!Number.isFinite(unitAmount)) bad('activation', 'non-finite damage'); // unreachable: bounded admission + saturation
    const id = state.nextId++;
    // S7 root: a fresh activation is its own root; S3: the slot riders are snapshotted on the act (act.rd).
    const act = { id, root: id, src: src.id, ab: p.id, team: src.team, at: p.attackType, atk: st.attack, unit: unitAmount, dx, dz, px, pz, tgt, cnt: {}, live: 1, halt: false, depth, rd: [...rd] };
    p = actPlan(act);
    state.acts[act.id] = act;
    state.work += p.work;
    credit(src.id, p.id, 'activations', 1);
    emit({ type: 'activate', src: src.id, ab: p.id, act: act.id, depth });
    const ctx = ctxOf(act, p, act.unit, src.x, src.z, dx, dz);
    for (const f of p.onActivation) applyEffect(ctx, f, src);
    shot(act, p);
    if (act.halt) state.work -= (p.burst - 1) * (1 + (p.delivery.kind === 'instant' ? 0 : p.volley)); // never queued
    else for (let k = 1; k < p.burst; k++) { state.queue.push({ at: state.t + k * p.burstInterval, seq: state.seq++, kind: 'shot', act: act.id }); act.live++; }
    release(act);
    return act.id;
  }
  function ctxOf(act, p, amount, ox, oz, dx, dz) {
    return { act, plan: p, src: act.src, ab: act.ab, at: act.at, atk: act.atk, amount, ox, oz, dx, dz, depth: act.depth, hitId: null };
  }
  function shapeOrigin(act, p, src) {
    if (p.shape.kind !== 'circle') return [src.x, src.z];
    if (p.mode === 'self') return [src.x, src.z];
    if (p.mode === 'target') { const e = index.get(act.tgt); return e && e.alive ? [e.x, e.z] : [act.px, act.pz]; }
    return [act.px, act.pz];
  }
  function shot(act, p) {
    const src = index.get(act.src);
    if (act.halt || !src || !src.alive || !stats(src).canAttack) { // remaining burst shots cancel for good
      if (p.delivery.kind !== 'instant') state.work -= p.volley; // reserved records of this shot never materialize
      haltAct(act); // drops the act's other queued shots/source-bound pulses now
      return;
    }
    const d = p.delivery;
    // Point mode: every shot (incl. later burst shots after the source moved) heads for the committed point (E02-V3-03).
    let [bx, bz] = p.mode === 'point' ? unit(act.px - src.x, act.pz - src.z, act.dx, act.dz) : [act.dx, act.dz];
    // Opt-in straight target burst: re-aim at each launch, not after launch.
    // Keep the original live target when possible; otherwise choose the highest-HP
    // eligible target ahead, then closer distance and stable entity id. Other bursts retain their committed heading.
    if (p.reaim) {
      const valid = e => eligible(src.team, src.id, p, e) && inRange(src, p, e) && (e.z - src.z) * facing(src) > 0;
      let target = index.get(act.tgt);
      if (!valid(target)) {
        ensureGrid();
        const R = p.range;
        target = null;
        let bestHp = -Infinity, bestDist = Infinity;
        for (const i of grid.query(src.x - R, src.z - R, src.x + R, src.z + R)) {
          const e = gridList[i];
          if (!valid(e)) continue;
          const hp = e.hp ?? 0, dist = nearOf(src.x, src.z, e);
          if (!target || hp > bestHp || (hp === bestHp && (dist < bestDist || (dist === bestDist && e.id < target.id)))) {
            target = e;
            bestHp = hp;
            bestDist = dist;
          }
        }
      }
      // No eligible enemy: release the reserved projectile records. Already fired
      // projectiles and later scheduled launch opportunities are unaffected.
      if (!target) { state.work -= p.volley; return; }
      act.tgt = target.id;
      act.px = target.x;
      act.pz = target.z;
      [bx, bz] = unit(target.x - src.x, target.z - src.z, act.dx, act.dz);
    }
    // S9 (§6.15-2): parallel origins across the source width read from the CURRENT shape at shot creation.
    const lane = p.lane, w = lane ? (lane.from === 'body' ? bodyHalfX(src.r, src.sh) + lane.pad : lane.half) : 0;
    // A swept lane fires each activation from one sector of the width in turn. The turn is this source's own activation
    // count in the ledger (saved with the run), so a restored run keeps the beat.
    const sweep = lane?.sweep ?? 1, fired = sweep > 1 ? ledgerOf(src.id)?.byAbility[p.id]?.activations ?? 1 : 1;
    const half = w / sweep, mid = -w + (2 * ((fired - 1) % sweep) + 1) * half;
    for (let i = 0; i < p.volley; i++) {
      let u = 0;
      if (lane) {
        const j = frac(act.id * 0.618034 + i * 0.381966) - 0.5;
        u = mid - half + ((i + 0.5 + lane.jitter * j) / p.volley) * 2 * half;
      }
      // With a lane, the fan opens away from the shooter's centre line (the left side leans left): never converge, then spread.
      const angle = sweep > 1 ? (w > 0 ? -p.spread / 2 * (u / w) : 0) : (lane ? -1 : 1) * fanAngle(i, p.volley, p.spread);
      const [dx, dz] = rotate(bx, bz, angle);
      credit(src.id, null, 'shots', 1);
      let sx = src.x, sz = src.z;
      if (lane) { sx += u * bz; sz -= u * bx; } // perpendicular to the base direction (forward ally: +x)
      if (d.kind === 'projectile') {
        // Point mode: travel to the committed point; a circle impact detonates there if nothing is struck first.
        const toPoint = p.mode === 'point' ? Math.hypot(act.px - src.x, act.pz - src.z) : Infinity;
        state.projectiles.push({ id: state.nextId++, act: act.id, ab: p.id, src: src.id, team: src.team, x: sx, z: sz, dx, dz,
          left: Math.min(d.maxDistance, toPoint), dmg: act.unit, pierce: d.pierce, hits: [],
          tgt: d.homing ? act.tgt : null, det: p.mode === 'point' && p.shape.kind === 'circle' });
        act.live++;
        const ctx = ctxOf(act, p, act.unit, src.x, src.z, dx, dz);
        for (const f of p.onProjectile) applyEffect(ctx, f, src);
      } else if (d.kind === 'instant') {
        const [ox, oz] = shapeOrigin(act, p, src);
        if (p.shape.kind !== 'single') emit({ type: 'shapeFx', phase: 'instant', src: act.src, ab: act.ab, act: act.id, x: ox, z: oz, dx, dz });
        applyShape(act, p, ox, oz, dx, dz, act.unit);
      } else {
        // One compressed record per area: pulse k fires at t0 + k*interval (E02-V3-01: records per area = 1, not pulses).
        const fixed = d.anchor === 'fixed', [ox, oz] = fixed ? shapeOrigin(act, p, src) : [0, 0], t0 = state.t + d.delay;
        const item = { at: t0, t0, k: 0, n: d.pulses, seq: state.seq++, kind: 'pulse', act: act.id, fixed, ox, oz, dx, dz };
        act.live++;
        if (item.at <= state.t + EPS) runPulse(item, act, p); else state.queue.push(item);
      }
    }
  }
  function runPulse(item, act, p) {
    while (item.k < item.n && item.at <= state.t + EPS) {
      let { ox, oz } = item;
      if (!item.fixed) {
        // Source-bound output (direct spray/aura) stops for good once its source dies or cannot attack;
        // fixed areas, fired projectiles and applied statuses are independent and continue.
        const src = index.get(act.src);
        if (act.halt || !src || !src.alive || !stats(src).canAttack) { state.work--; haltAct(act); release(act); return; }
        [ox, oz] = shapeOrigin(act, p, src);
      }
      emit({ type: 'shapeFx', phase: 'pulse', src: act.src, ab: act.ab, act: act.id, x: ox, z: oz, dx: item.dx, dz: item.dz, pulse: item.k });
      applyShape(act, p, ox, oz, item.dx, item.dz, act.unit);
      item.k++;
      item.at = item.t0 + item.k * p.delivery.interval; // same schedule as uncompressed pulses: (t + delay) + k*interval
    }
    // A source-bound area whose act was halted during this pulse (e.g. a reaction stunned the source) is not requeued.
    if (item.k < item.n && !(act.halt && !item.fixed)) state.queue.push(item); else { state.work--; release(act); }
  }
  /** opt.must: entity struck first (always included); opt.s: judge positions at this fraction of the step
   *  (contact time, E02-06R); opt.exclude: origin entity of a follow-up. */
  function applyShape(act, p, ox, oz, dx, dz, amount, opt = {}) {
    const sh = p.shape;
    if (sh.kind === 'single') { const e = index.get(act.tgt); if (e && hitTarget(act, p, e, amount, ox, oz, dx, dz)) runChain(act, p, e, amount, dx, dz); return; }
    let box;
    if (sh.kind === 'line') {
      const ex = ox + dx * sh.length, ez = oz + dz * sh.length, w = sh.width / 2;
      box = [Math.min(ox, ex) - w, Math.min(oz, ez) - w, Math.max(ox, ex) + w, Math.max(oz, ez) + w];
    } else box = [ox - sh.radius, oz - sh.radius, ox + sh.radius, oz + sh.radius];
    const hits = [], at = opt.s ?? 1;
    for (const e of candidates(box[0], box[1], box[2], box[3])) {
      if (e === opt.exclude || opt.skip?.includes(e.id) || !eligible(act.team, act.src, p, e)) continue;
      const q = at === 1 ? e : { x: e.px + (e.x - e.px) * at, z: e.pz + (e.z - e.pz) * at, r: e.r };
      // S1: one list entry per entity when any sub-circle is inside (entity-level dedup by construction).
      const inside = e === opt.must || anyCircle(e, q, c => (sh.kind === 'circle' ? inCircle(ox, oz, sh.radius, c) : sh.kind === 'line' ? inLine(ox, oz, dx, dz, sh.length, sh.width, c) : inCone(ox, oz, dx, dz, sh.radius, sh.angleDeg, c)));
      if (inside) hits.push([e === opt.must ? -1 : nearOf(ox, oz, e, q), e]);
    }
    hits.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id);
    for (let i = 0; i < hits.length && i < sh.maxTargets; i++) hitTarget(act, p, hits[i][1], amount, ox, oz, dx, dz, opt.proj ?? null);
  }
  /** proj: id of the projectile that really touched (direct or its own blast); chain and follow-up hits have none. */
  function hitTarget(act, p, e, amount, ox, oz, dx, dz, proj = null, through = false) {
    if (!eligible(act.team, act.src, p, e)) return false;
    const hostile = p.filter === 'hostile';
    credit(act.src, act.ab, 'hits', 1);
    const hitId = ++state.hitSeq; // S7: own counter, never nextId (entity/act/projectile ids unchanged)
    if (hostile) emit({ type: 'hit', tgt: e.id, src: act.src, ab: act.ab, act: act.id, root: act.root, hitId, amount, x: e.x, z: e.z, ...(proj === null ? {} : { proj, cx: ox, cz: oz }) });
    const ctx = ctxOf(act, p, amount, ox, oz, dx, dz);
    ctx.hitId = hitId;
    ctx.hitTarget = e;
    const src = index.get(act.src);
    // A non-blocking numeric port takes the hit but does not trigger a
    // secondary blast/arc from a projectile that has not hit a solid target.
    for (const f of p.onHit) if (!through || f.op.kind !== 'cast') applyEffect(ctx, f, f.to === 'target' ? e : src);
    if (hostile && act.depth === 0 && e.alive) for (const r of e.reactions) if (r.on === 'struck') react(e, r, act.src);
    return true;
  }
  /** Chain (e.g. chained shock): from the last struck target to the nearest unvisited eligible target within
   *  range (ties by id), amount x falloff per jump, at most `jumps`. Iterative, chain hits never chain again. */
  function runChain(act, p, first, amount, dx, dz, skip = []) {
    const c = p.chain;
    if (!c) return;
    const seen = new Set([first.id, ...skip]);
    let cur = first, amt = amount;
    for (let k = 1; k <= c.jumps; k++) {
      amt *= c.falloff;
      let best = null, bd = Infinity;
      for (const e of candidates(cur.x - c.range, cur.z - c.range, cur.x + c.range, cur.z + c.range)) {
        if (seen.has(e.id) || !eligible(act.team, act.src, p, e)) continue;
        if (e.sh === null ? Math.hypot(e.x - cur.x, e.z - cur.z) > c.range + e.r : reach(cur.x, cur.z, e.x, e.z, e.r, e.sh) > c.range) continue;
        const dist = nearOf(cur.x, cur.z, e);
        if (dist < bd || (dist === bd && e.id < best.id)) { best = e; bd = dist; }
      }
      if (!best) return;
      seen.add(best.id);
      emit({ type: 'chain', src: act.src, ab: act.ab, act: act.id, from: cur.id, tgt: best.id, k });
      const [ux, uz] = unit(best.x - cur.x, best.z - cur.z, dx, dz);
      hitTarget(act, p, best, amt, cur.x, cur.z, ux, uz);
      cur = best;
    }
  }
  /** Follow-up attack from a hit/killed target (ricochet, spread on kill). Uses the parent attack's snapshot
   *  (attack, team, source), origin = target position, depth 1 (no reactions, no kill triggers, no further cast). */
  function followUp(ctx, p, origin) {
    const parent = ctx.act;
    if (!parent) return;
    // S7: the follow-up inherits the parent's root; S3: riders are not inherited (own plan only).
    const act = { id: state.nextId++, root: parent.root, src: parent.src, ab: p.id, team: parent.team, at: p.attackType, atk: parent.atk, unit: parent.atk * p.coef,
      dx: ctx.dx, dz: ctx.dz, px: origin.x, pz: origin.z, tgt: null, cnt: {}, live: 1, halt: false, depth: 1, rd: [] };
    state.acts[act.id] = act;
    credit(act.src, p.id, 'activations', 1);
    emit({ type: 'cast', src: act.src, ab: p.id, act: act.id, from: origin.id, parent: parent.id });
    if (p.mode === 'self') applyShape(act, p, origin.x, origin.z, ctx.dx, ctx.dz, act.unit, { exclude: origin });
    else {
      let best = null, bd = Infinity;
      for (const e of candidates(origin.x - p.range, origin.z - p.range, origin.x + p.range, origin.z + p.range)) {
        if (e === origin || !eligible(act.team, act.src, p, e)) continue;
        if (e.sh === null ? Math.hypot(e.x - origin.x, e.z - origin.z) > p.range + e.r : reach(origin.x, origin.z, e.x, e.z, e.r, e.sh) > p.range) continue;
        const dist = nearOf(origin.x, origin.z, e);
        if (dist < bd || (dist === bd && e.id < best.id)) { best = e; bd = dist; }
      }
      if (best) {
        act.tgt = best.id;
        const [ux, uz] = unit(best.x - origin.x, best.z - origin.z, ctx.dx, ctx.dz);
        applyShape(act, p, origin.x, origin.z, ux, uz, act.unit);
      }
    }
    release(act);
  }
  function react(owner, r, otherId) {
    const p = plan(r.ab), other = index.get(otherId), st = stats(owner);
    if (!owner.alive || !st.canAttack || firedNow(owner, p.id)) return;
    if (p.mode === 'target' && !eligible(owner.team, owner.id, p, other)) return;
    // Per-opponent reaction cooldown (reaction period) on top of the shared per-tick activation cap.
    const key = 'r|' + owner.id + '|' + p.id + '|' + otherId;
    if ((state.gates[key] ?? -1) > state.t + EPS || saturated(owner, p)) return;
    state.gates[key] = state.t + periodOf(p, st);
    markFired(owner, p.id);
    activate(owner, p, p.mode === 'target' ? { targetId: otherId } : {}, 1);
  }
  function moveProjectiles() {
    const n = state.projectiles.length;
    let removed = false;
    for (let i = 0; i < n; i++) {
      const pr = state.projectiles[i], act = state.acts[pr.act], p = actPlan(act), d = p.delivery;
      if (pr.tgt !== null) {
        // Homing: turn toward the tracked target by at most turnRate*DT; no RNG. Still hits only by real contact.
        const e = index.get(pr.tgt);
        if (e && e.alive && e.hittable) {
          const a = angleTo(pr.dx, pr.dz, e.x - pr.x, e.z - pr.z);
          [pr.dx, pr.dz] = unit(...rotate(pr.dx, pr.dz, Math.max(-d.homing.turn, Math.min(d.homing.turn, a))), pr.dx, pr.dz);
        } else if (d.homing.lost === 'straight') pr.tgt = null;
        else { pr.dead = true; removed = true; emit({ type: 'expire', proj: pr.id, src: pr.src, ab: pr.ab, lost: true }); release(act); continue; }
      }
      const full = d.speed * DT, step = Math.min(full, pr.left), x1 = pr.x + pr.dx * step, z1 = pr.z + pr.dz * step, rr = d.radius;
      // The projectile flies only the fraction `f` of this step before it ends; targets are swept over the same
      // fraction of their step (E02-V3-04). Contact at segment fraction s happens at step time s*f.
      const f = step < full ? step / full : 1;
      const hits = [];
      // Consume grid indices directly; effects which may query the grid run
      // only after this read-only pass. Contact time/ordering stay identical.
      ensureGrid();
      const ids=grid.query(Math.min(pr.x,x1)-rr,Math.min(pr.z,z1)-rr,Math.max(pr.x,x1)+rr,Math.max(pr.z,z1)+rr);
      for (const ix of ids) {
        const e=gridList[ix];
        if (e.id === pr.src || !eligible(pr.team, pr.src, p, e) || pr.hits.includes(e.id)) continue;
        // Relative sweep: target moved continuously prev(px,pz) -> (x,z) during this step (teleports reset prev).
        const ex = f === 1 ? e.x : e.px + (e.x - e.px) * f, ez = f === 1 ? e.z : e.pz + (e.z - e.pz) * f;
        let s;
        if (e.sh === null) s = sweepCircle(pr.x - e.px, pr.z - e.pz, x1 - ex, z1 - ez, 0, 0, e.r + rr);
        else { // S1: earliest entry over the sub-circles = this entity's single contact candidate
          s = -1;
          for (const c of e.sh) {
            const v = sweepCircle(pr.x - e.px - c.x, pr.z - e.pz - c.z, x1 - ex - c.x, z1 - ez - c.z, 0, 0, c.r + rr);
            if (v >= 0 && (s < 0 || v < s)) s = v;
          }
        }
        if (s >= 0) hits.push([s, e]);
      }
      if(hits.length>1)hits.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id);
      let done = false;
      for (const [s, e] of hits) {
        const cx = pr.x + (x1 - pr.x) * s, cz = pr.z + (z1 - pr.z) * s;
        // A through-port receives a single contact for this projectile but
        // neither absorbs range/penetration nor triggers an impact explosion.
        // A later blast must not hit the same port a second time.
        if (e.projectileThrough) {
          if (hitTarget(act, p, e, pr.dmg, cx, cz, pr.dx, pr.dz, pr.id, true)) pr.hits.push(e.id);
          continue;
        }
        if (p.shape.kind === 'circle') { applyShape(act, p, cx, cz, pr.dx, pr.dz, pr.dmg, { must: e, s: s * f, proj: pr.id, skip: pr.hits }); done = true; break; }
        if (!hitTarget(act, p, e, pr.dmg, cx, cz, pr.dx, pr.dz, pr.id)) continue;
        runChain(act, p, e, pr.dmg, pr.dx, pr.dz, pr.hits);
        pr.hits.push(e.id); pr.pierce--; pr.dmg *= d.retain;
        if (pr.pierce === 0) { done = true; break; }
      }
      if (!done) {
        pr.x = x1; pr.z = z1; pr.left -= step;
        if (pr.left <= EPS) {
          done = true;
          if (pr.det) { emit({ type: 'detonate', proj: pr.id, src: pr.src, ab: pr.ab, x: pr.x, z: pr.z }); applyShape(act, p, pr.x, pr.z, pr.dx, pr.dz, pr.dmg, { s: f, proj: pr.id, skip: pr.hits }); } // judged at arrival time f (E02-V4-01)
          else emit({ type: 'expire', proj: pr.id, src: pr.src, ab: pr.ab });
        }
      }
      if (done) { pr.dead = true; removed = true; release(act); }
    }
    if (removed) { const before = state.projectiles.length; state.projectiles = state.projectiles.filter(pr => !pr.dead); state.work -= before - state.projectiles.length; }
  }
  function runQueue() {
    if (!state.queue.length) return;
    const due = [], rest = [];
    for (const q of state.queue) (q.at <= state.t + EPS ? due : rest).push(q);
    if (!due.length) return;
    state.queue = rest;
    due.sort((a, b) => a.at - b.at || a.seq - b.seq);
    for (const q of due) {
      const act = state.acts[q.act], p = actPlan(act);
      if (q.kind === 'shot') { state.work--; shot(act, p); release(act); } else runPulse(q, act, p);
    }
  }
  function autoFire(lead) {
    const leads=Array.isArray(lead)?new Map(lead.map(l=>[l.ability,l])):null;
    for (const e of state.entities) {
      if (!e.alive || !e.slots.length) continue;
      for (const slot of e.slots) {
        if (!e.alive || !slot.auto || slot.next > state.t + EPS || firedNow(e, slot.ab)) continue;
        const st = stats(e);
        if (!st.canAttack) break;
        const p = plan(slot.ab), aim = autoAim(e, p, leads?leads.get(p.id):lead);
        if (!aim || saturated(e, p)) continue;
        activate(e, p, aim, 0, slot.rd, slot.atk, slot.heal);
        markFired(e, slot.ab);
        const period = periodOf(p, st);
        slot.next = slot.next + period > state.t ? slot.next + period : state.t + period;
      }
    }
  }
  function contacts() {
    for (const e of state.entities) {
      if (!e.alive || !e.reactions.some(r => r.on === 'contact')) continue;
      const others = candidates(e.x - e.r, e.z - e.r, e.x + e.r, e.z + e.r)
        .filter(o => o.alive && o.hittable && o.team !== e.team && (e.sh === null && o.sh === null ? Math.hypot(o.x - e.x, o.z - e.z) <= o.r + e.r
          : anyCircle(o, o, a => anyCircle(e, e, b => Math.hypot(a.x - b.x, a.z - b.z) <= a.r + b.r))))
        .sort((a, b) => a.id - b.id);
      for (const o of others) for (const r of e.reactions) if (r.on === 'contact' && e.alive) react(e, r, o.id);
    }
  }

  // Per-entity ledgers live while the entity exists or something it sourced can still deal damage
  // (acts with projectiles/queued shots/pulses, status instances). Then the record is emitted once
  // as a 'retire' event and folded into a per-label aggregate, so state does not grow with history.
  function retireLedgers() {
    const ids = Object.keys(state.ledger);
    if (ids.length <= state.entities.length) return;
    const busy = new Set();
    for (const a of Object.values(state.acts)) busy.add(a.src);
    for (const e of state.entities) for (const x of e.st) busy.add(x.src);
    for (const k of ids) {
      const id = Number(k);
      if (index.has(id) || busy.has(id)) continue;
      const l = state.ledger[k];
      let agg = state.retired.find(x => x.label === l.label);
      if (!agg) {
        if (state.retired.length < MAX_RETIRED_LABELS) state.retired.push(agg = { label: l.label, entities: 0, ...totals(), byAbility: {} });
        else agg = state.retiredOther ??= { label: null, entities: 0, ...totals(), byAbility: {} };
      }
      agg.entities++;
      for (const f of Object.keys(totals())) agg[f] += l[f];
      for (const [ab, b] of Object.entries(l.byAbility)) {
        const t = agg.byAbility[ab] ??= { activations: 0, hits: 0, damage: 0, healing: 0, kills: 0, portDamage: 0, portHealing: 0 };
        for (const f of Object.keys(t)) t[f] += b[f];
      }
      emit({ type: 'retire', src: id, label: l.label, ledger: structuredClone(l) });
      delete state.ledger[k];
    }
  }

  // ----- external owner commands (synchronous, between steps) -----
  function need(id) { const e = index.get(id); if (!e) bad('id', 'unknown entity ' + id); return e; }
  // Narrow, detached query for domain movement/target selection and display.
  // Static metadata and status records are intentionally not cloned here.
  // Effective stats are computed only when the consumer actually needs them.
  function bodyView(e, withStats = false) {
    if (!e) return undefined;
    const out = { id:e.id,label:e.label,team:e.team,defense:e.defense,vitals:e.vitals,
      portAffinity:e.pa,hp:e.hp,maxHp:e.maxHp,x:e.x,z:e.z,r:e.r,
      circles:e.sh===null?null:Object.freeze(e.sh.map(c=>Object.freeze({...c}))),
      alive:e.alive,hittable:e.hittable,killable:e.killable };
    if(withStats)Object.assign(out,stats(e));
    return Object.freeze(out);
  }
  const api = {
    spawn(spec) {
      const { slots, reactions, shape } = admitSpawn(spec, plans);
      if (shape.sh && shapeLoad(null) + shape.sh.length > MAX_SHAPE_CIRCLES) bad('spawn.circles', 'shape budget: session sub-circles exceed ' + MAX_SHAPE_CIRCLES);
      const e = { id: state.nextId++, label: spec.label, ...(spec.targetMeta === undefined ? {} : { targetMeta: structuredClone(spec.targetMeta) }), team: spec.team, defense: spec.defense, vitals: spec.vitals, pa: spec.vitals === 'port' ? spec.portAffinity : null,
        ...(spec.projectileThrough ? { projectileThrough:true } : {}),
        hp: spec.vitals === 'hp' ? spec.hp : null, maxHp: spec.vitals === 'hp' ? spec.maxHp : null,
        x: spec.x, z: spec.z, px: spec.x, pz: spec.z, r: shape.r, sh: shape.sh, base: { attack: spec.attack, attackSpeed: spec.attackSpeed, moveSpeed: spec.moveSpeed },
        alive: true, hittable: spec.hittable, killable: spec.killable, displaceable: spec.displaceable, guidance: spec.guidance, slots, reactions, st: [], fired: {} };
      state.entities.push(e); index.set(e.id, e); gridDirty = true;
      state.ledger[e.id] = { label: e.label, ...totals(), byAbility: {} };
      return e.id;
    },
    remove(id) { const e = need(id); haltActsOf(id); e.alive = false; e.st.length = 0; state.entities = state.entities.filter(x => x !== e); index.delete(id); gridDirty = true; emit({ type: 'remove', tgt: id }); },
    /** Teleport/spawn placement: no swept path this step. */
    place(id, x, z) { const e = need(id); e.x = e.px = coord(x, 'x'); e.z = e.pz = coord(z, 'z'); gridDirty = true; },
    /** Continuous movement before step(): projectiles sweep against the path from the step-start position. */
    move(id, x, z) { const e = need(id); coord(x, 'x'); coord(z, 'z'); e.x = x; e.z = z; gridDirty = true; },
    setBase(id, patch) {
      const e = need(id);
      for (const k of Object.keys(patch)) if (!own(e.base, k)) bad('base.' + k, 'unknown stat');
      admitStats(patch, 'base.');
      Object.assign(e.base, patch);
      if (!stats(e).canAttack) haltActsOf(e.id);
    },
    setHittable(id, v) { need(id).hittable = bool(v, 'hittable'); gridDirty = true; },
    /** S1: replace the hit shape between steps ({r} single or {circles} 2..8). HP, statuses, slots, acts, position
     *  and previous position are unchanged; no event (the caller records the domain fact). Applies from the next step. */
    setShape(id, shapeIn) {
      const e = need(id);
      if (!shapeIn || typeof shapeIn !== 'object' || Object.keys(shapeIn).some(k => k !== 'r' && k !== 'circles')) bad('shape', 'r or circles only');
      const shape = admitShape(shapeIn, 'shape.');
      if (shape.sh && shapeLoad(e) + shape.sh.length > MAX_SHAPE_CIRCLES) bad('shape.circles', 'shape budget: session sub-circles exceed ' + MAX_SHAPE_CIRCLES);
      e.r = shape.r; e.sh = shape.sh; gridDirty = true;
    },
    /** S2 (§6.14.1): atomic ability-set replacement on the same entity. Kept abilities keep next/fired; `from` inherits the
     *  replaced ability's next; new ones are ready now. Removed abilities' source-bound scheduled output (queued burst shots,
     *  source-anchored pulses) halts and returns its reserved work once; fired projectiles, fixed areas, statuses and
     *  follow-ups continue with their activation snapshot. id/HP/port policy/statuses/position/shape/defense unchanged. */
    setAbilities(id, set) {
      const e = need(id);
      if (!set || typeof set !== 'object' || Object.keys(set).some(k => k !== 'abilities' && k !== 'reactions')) bad('abilities', 'abilities/reactions only');
      const { slots, reactions } = admitSlots(set.abilities, set.reactions, plans, guidanceCheck(plans, e.guidance, 'abilities.'), 'abilities.', true);
      const old = new Map(e.slots.map(x => [x.ab, x])), keep = new Set(slots.map(x => x.ab)), used = new Set();
      for (const [i, sl] of slots.entries()) {
        if (sl.from === undefined) continue;
        if (!old.has(sl.from) || keep.has(sl.from)) bad('abilities.' + i + '.from', 'from must name a current slot that the new set drops');
        if (used.has(sl.from)) bad('abilities.' + i + '.from', 'each from is used once');
        used.add(sl.from);
      }
      // ---- all checks passed: apply ----
      const removed = new Set([...old.keys()].filter(ab => !keep.has(ab)));
      const fired = {};
      e.slots = slots.map(sl => {
        const was = old.get(sl.ab);
        if (was) { if (own(e.fired, sl.ab)) fired[sl.ab] = e.fired[sl.ab]; return { ab: sl.ab, auto: sl.auto, next: was.next, rd: sl.rd, ...(sl.atk === undefined ? {} : { atk: sl.atk }), ...(sl.heal===undefined?{}:{heal:sl.heal}) }; }
        if (sl.from !== undefined) return { ab: sl.ab, auto: sl.auto, next: old.get(sl.from).next, rd: sl.rd, ...(sl.atk === undefined ? {} : { atk: sl.atk }), ...(sl.heal===undefined?{}:{heal:sl.heal}) };
        return { ab: sl.ab, auto: sl.auto, next: state.t, rd: sl.rd, ...(sl.atk === undefined ? {} : { atk: sl.atk }), ...(sl.heal===undefined?{}:{heal:sl.heal}) };
      });
      e.fired = fired;
      e.reactions = reactions;
      if (removed.size) {
        const ids = new Set();
        for (const q of state.queue) { const a = state.acts[q.act]; if (a.src === id && removed.has(a.ab) && !a.halt && !(q.kind === 'pulse' && q.fixed)) { a.halt = true; ids.add(a.id); } }
        haltActs(ids);
      }
    },
    /** S8 (§6.14.4): change the defense class (4 classes). Same id/HP/port policy/slots/statuses/shape/hittable.
     *  Later direct hits use the new class; running DoTs keep their application snapshot. Rejected on portAffinity 'none'. */
    setDefense(id, type) {
      const e = need(id);
      if (!DEFENSE_TYPES.includes(type)) bad('defense', 'unknown defense type');
      if (e.pa === 'none') bad('defense', 'portAffinity none body has no affinity to change');
      e.defense = type;
    },
    /** Manual activation now. Rejections return a reason and change nothing. */
    activate(id, abilityId, aim) {
      const e = index.get(id);
      if (!e || !e.alive) return { ok: false, reason: 'dead' };
      const slot = e.slots.find(s => s.ab === abilityId);
      if (!slot) return { ok: false, reason: 'unknown-ability' };
      const st = stats(e);
      if (!st.canAttack) return { ok: false, reason: 'restricted' };
      if (slot.next > state.t + EPS || firedNow(e, abilityId)) return { ok: false, reason: 'cooldown' };
      const p = plan(abilityId);
      let a = {};
      if (p.mode === 'target') {
        const t = index.get(aim?.targetId);
        if (!eligible(e.team, e.id, p, t)) return { ok: false, reason: 'invalid-aim' };
        if (!inRange(e, p, t)) return { ok: false, reason: 'out-of-range' };
        a = { targetId: t.id };
      } else if (p.mode === 'point') {
        if (!aim || !Number.isFinite(aim.x) || !Number.isFinite(aim.z)) return { ok: false, reason: 'invalid-aim' };
        if (Math.hypot(aim.x - e.x, aim.z - e.z) > p.range) return { ok: false, reason: 'out-of-range' };
        a = { x: aim.x, z: aim.z };
      } else if (aim !== undefined && aim !== null) return { ok: false, reason: 'invalid-aim' };
      if (saturated(e, p)) return { ok: false, reason: 'saturated' };
      const act = activate(e, p, a, 0, slot.rd, slot.atk, slot.heal);
      markFired(e, abilityId);
      slot.next = state.t + periodOf(p, st);
      return { ok: true, act };
    },
    /** One fixed step (kernel DT). Order: clock, statuses, scheduled shots/pulses, auto activations, projectiles, contacts, cleanup. */
    step(lead) {
      state.tick++; state.t += DT;
      tickStatuses();
      runQueue();
      autoFire(lead);
      moveProjectiles();
      contacts();
      if (state.entities.some(e => !e.alive)) {
        state.entities = state.entities.filter(e => { if (!e.alive) index.delete(e.id); return e.alive; });
        gridDirty = true;
      }
      if (state.tick % GATE_PRUNE_TICKS === 0) for (const k of Object.keys(state.gates)) if (state.gates[k] <= state.t + EPS) delete state.gates[k];
      for (const e of state.entities) { e.px = e.x; e.pz = e.z; }
      haltSweep();
      retireLedgers();
    },
    drainEvents() { const out = events; events = []; return out; },
    // ----- read-only queries (detached copies) -----
    get tick() { return state.tick; },
    get time() { return state.t; },
    ids() { return state.entities.map(e => e.id); },
    body(id,withStats=false) { return bodyView(index.get(id),withStats); },
    // Preserve entity insertion order and the exact alive/hittable predicate.
    targetBodies(team,hpOnly=false) {
      const out=[];
      for(const e of state.entities)
        if(e.team===team&&e.alive&&e.hittable&&(!hpOnly||e.hp!==null))out.push(bodyView(e));
      return out;
    },
    /** Read-only world velocity (m/s) of the move made since the last step; a teleport reads 0. */
    motion(id) { const e = index.get(id); return e ? { vx: (e.x - e.px) / DT, vz: (e.z - e.pz) / DT } : { vx: 0, vz: 0 }; },
    entity(id) {
      const e = index.get(id); if (!e) return undefined;
      const s = stats(e);
      return Object.freeze({ id: e.id, label: e.label, ...(e.targetMeta === undefined ? {} : { targetMeta: structuredClone(e.targetMeta) }), team: e.team, defense: e.defense, vitals: e.vitals, portAffinity: e.pa, hp: e.hp, maxHp: e.maxHp, x: e.x, z: e.z, r: e.r,
        circles: e.sh === null ? null : Object.freeze(e.sh.map(c => Object.freeze({ ...c }))),
        alive: e.alive, hittable: e.hittable, killable: e.killable, attack: s.attack, attackSpeed: s.attackSpeed, moveSpeed: s.moveSpeed, canMove: s.canMove, canAttack: s.canAttack,
        statuses: Object.freeze(e.st.map(x => Object.freeze({ effect: x.e, src: x.src, group: x.g, stacks: x.stacks, remaining: x.until - state.t }))) });
    },
    projectiles() { return state.projectiles.map(p => Object.freeze({ id: p.id, ab: p.ab, act: p.act, src: p.src, x: p.x, z: p.z, dx: p.dx, dz: p.dz, dmg: p.dmg })); },
    /** S4-like read-only slot view (CD-E03 §6.11 S4 is conditional; E04 tests and BA read slots through this). */
    // Effective friendly recovery stat uses the same status modifiers as the actual activation, not hostile attack base.
    recoveryPower(id,ability) { const e=index.get(id), slot=e?.slots.find(s=>s.ab===ability);return slot?.heal===undefined?undefined:stats(e,slot.heal).attack; },
    // Neutral single-target basic damage rate, using the installed slot and the
    // same effective status/cadence calculation as an actual activation.
    attackRate(id, ability) {
      const e=index.get(id), slot=e?.slots.find(s=>s.ab===ability);
      if(!slot)return undefined;
      const p=plan(ability);if(!p)return undefined;
      const st=stats(e,slot.atk??e.base.attack);
      if(!e.alive||!st.canAttack)return {attack:0,period:p.period};
      // Rate is assembled in the caller from the canonical catalog ability.
      return {attack:st.attack,period:periodOf(p,st)};
    },
    slots(id) { const e = index.get(id); return e ? e.slots.map(x => Object.freeze({ ability: x.ab, auto: x.auto, next: x.next, riders: Object.freeze([...x.rd]), ...(x.atk === undefined ? {} : { attack: x.atk }), ...(x.heal===undefined?{}:{recoveryPower:x.heal}) })) : undefined; },
    /** Read-only fixed circular areas, filtered by ability and/or casting body. */
    fixedCircleAreas(abilities, source) {
      const out = [];
      for (const q of state.queue) {
        if (q.kind !== 'pulse' || !q.fixed) continue;
        const act = state.acts[q.act];
        if (source !== undefined && act.src !== source) continue;
        if (abilities !== undefined && !abilities.has(act.ab)) continue;
        const p = actPlan(act);
        if (p.shape.kind !== 'circle') continue;
        out.push({ id:act.id, x:q.ox, z:q.oz, radius:p.shape.radius,
          from:q.t0, until:q.t0+(q.n-1)*p.delivery.interval });
      }
      return out;
    },
    /** Read-only presentation of a fixed, already-fired area travelling to its first impact. */
    pendingFixedImpacts(ability) {
      const out = [];
      for (const q of state.queue) {
        if (q.kind !== 'pulse' || !q.fixed || q.k !== 0) continue;
        const act = state.acts[q.act];
        if (act.ab !== ability) continue;
        const src = index.get(act.src);
        const delay = actPlan(act).delivery.delay;
        out.push({id:q.act, src:act.src, x:q.ox, z:q.oz, at:q.at, launchAt:q.at-delay,
          ox:src?.x ?? null, oz:src?.z ?? null});
      }
      return out;
    },
    pending() { return state.queue.map(q => Object.freeze({ at: q.at, kind: q.kind, act: q.act, ab: state.acts[q.act].ab, remaining: q.kind === 'pulse' ? q.n - q.k : 1 })); },
    /** Scheduled work counted against MAX_PENDING: queued records + live projectiles + shots not yet fired. */
    load() { return state.work; },
    ledger() { return structuredClone(state.ledger); },
    /** Retired ledgers: per-label aggregates (bounded) plus one overflow bucket. Labels are opaque; safe own keys. */
    retired() { return { labels: Object.fromEntries(state.retired.map(x => [x.label, structuredClone(x)])), other: structuredClone(state.retiredOther) }; },
    snapshot() { assertFinite(state); return JSON.parse(JSON.stringify(state)); },
    digest() { return hash(canonical(JSON.parse(JSON.stringify(state)))).toString(16).padStart(8, '0'); },
  };
  return Object.freeze(api);
}
