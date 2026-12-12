// CD-E01 independent L2 combat judgement engine. Not wired into the product (core/B01~05 unchanged).
// One session = one plain serializable state + derived runtime caches. Synchronous, deterministic,
// no DOM, wall clock or ambient entropy. Content IDs are opaque: execution depends only on rule kinds and values.
import { DT, ValidationError, requireFinite, requireUint32 } from '../../kernel/contracts.js';
import { hash } from '../../kernel/hash.js';
import { createRng, chance } from '../../kernel/rng.js';
import { DEFENSE_TYPES, ATTACK_TYPES, L2_RULES_VERSION } from './contracts.js';
import { rotate, unit, fanAngle, inCircle, inLine, inCone, sweepCircle, createGrid } from './geometry.js';

export const L2_STATE_VERSION = 1;
const EPS = 1e-9;
const COORD_LIMIT = 100000;
const GATE_PRUNE_TICKS = 60;
const own = Object.hasOwn;
const bad = (field, msg) => { throw new ValidationError(field, msg); };

// ---------- catalog → immutable runtime plans (derived, never saved) ----------
function planEffect(d) {
  const x = d.data, op = { ...x.op };
  for (const k of Object.keys(op)) if (op[k] && typeof op[k] === 'object' && own(op[k], 'unit')) op[k] = op[k].value;
  return Object.freeze({
    id: d.id, trigger: x.trigger, to: x.to, op: Object.freeze(op),
    duration: x.duration?.value ?? null, interval: x.interval?.value ?? null,
    policy: x.stacking?.policy ?? null, max: x.stacking?.max ?? 1,
    when: x.when ?? null, chance: x.chance ?? null,
    perActivation: x.limit?.perActivation ?? null, cooldown: x.limit?.targetCooldown?.value ?? null,
  });
}
function planAbility(d, effects) {
  const x = d.data, flat = r => Object.freeze(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v && typeof v === 'object' && own(v, 'unit') ? v.value : v])));
  const delivery = flat(x.delivery), shape = flat(x.shape);
  const effs = x.effects.map(id => effects.get(id));
  const by = t => Object.freeze(effs.filter(e => e.trigger === t));
  const pulses = delivery.kind === 'area' ? delivery.pulses : 1;
  return Object.freeze({
    id: d.id, attackType: x.attackType ?? null, coef: x.coefficient, period: x.period.value, range: x.range.value,
    mode: x.targeting.mode, select: x.targeting.select ?? null, filter: x.filter,
    volley: x.volley.count, spread: x.volley.spreadDeg, burst: x.burst.count, burstInterval: x.burst.interval.value,
    delivery: Object.freeze({ ...delivery, pierce: delivery.pierce ? delivery.pierce.maxTargets : 1, retain: delivery.pierce ? delivery.pierce.retain : 1 }),
    shape, units: x.volley.count * x.burst.count * pulses,
    onActivation: by('activation'), onProjectile: by('projectile'), onHit: by('hit'), onKill: by('kill'),
  });
}
function buildPlans(catalog) {
  const effects = new Map(), abilities = new Map();
  for (const d of catalog.list('l2effect')) effects.set(d.id, planEffect(d));
  for (const d of catalog.list('l2ability')) abilities.set(d.id, planAbility(d, effects));
  return { effects, abilities };
}
function affinityTable(catalog, id) {
  const d = catalog.require('l2affinity', id).data;
  return Object.freeze(Object.fromEntries(ATTACK_TYPES.map(a => [a, Object.freeze({ ...d[a] })])));
}

// ---------- admission of external owner input ----------
const SPAWN_KEYS = ['label', 'team', 'defense', 'vitals', 'hp', 'maxHp', 'x', 'z', 'r', 'attack', 'attackSpeed', 'moveSpeed', 'killable', 'displaceable', 'hittable', 'abilities', 'reactions'];
const nonneg = (v, f) => { requireFinite(v, f); if (v < 0) bad(f, 'nonnegative required'); return v; };
const coord = (v, f) => { requireFinite(v, f); if (Math.abs(v) > COORD_LIMIT) bad(f, 'coordinate out of range'); return v; };
const bool = (v, f) => { if (typeof v !== 'boolean') bad(f, 'boolean required'); return v; };
function admitSpawn(spec, plans) {
  if (!spec || typeof spec !== 'object') bad('spawn', 'object required');
  for (const k of Object.keys(spec)) if (!SPAWN_KEYS.includes(k)) bad('spawn.' + k, 'unknown field');
  if (typeof spec.label !== 'string' || !spec.label) bad('spawn.label', 'opaque nonempty label required');
  if (spec.team !== 'ally' && spec.team !== 'enemy') bad('spawn.team', 'ally|enemy');
  if (!DEFENSE_TYPES.includes(spec.defense)) bad('spawn.defense', 'unknown defense type');
  if (spec.vitals === 'hp') {
    requireFinite(spec.maxHp, 'spawn.maxHp'); requireFinite(spec.hp, 'spawn.hp');
    if (!(spec.maxHp > 0) || !(spec.hp > 0) || spec.hp > spec.maxHp) bad('spawn.hp', '0 < hp <= maxHp required');
  } else if (spec.vitals === 'port') {
    if (own(spec, 'hp') || own(spec, 'maxHp')) bad('spawn.hp', 'port vitals are owned outside L2');
  } else bad('spawn.vitals', 'hp|port');
  coord(spec.x, 'spawn.x'); coord(spec.z, 'spawn.z'); nonneg(spec.r, 'spawn.r');
  nonneg(spec.attack, 'spawn.attack'); nonneg(spec.attackSpeed, 'spawn.attackSpeed'); nonneg(spec.moveSpeed, 'spawn.moveSpeed');
  for (const k of ['killable', 'displaceable', 'hittable']) bool(spec[k], 'spawn.' + k);
  if (!Array.isArray(spec.abilities) || !Array.isArray(spec.reactions)) bad('spawn.abilities', 'arrays required');
  const seen = new Set();
  const slots = spec.abilities.map((a, i) => {
    if (!a || Object.keys(a).some(k => k !== 'ability' && k !== 'auto')) bad('spawn.abilities.' + i, 'ability/auto only');
    if (!plans.abilities.has(a.ability)) bad('spawn.abilities.' + i, 'unknown ability ' + a.ability);
    if (seen.has(a.ability)) bad('spawn.abilities.' + i, 'duplicate ability slot');
    seen.add(a.ability);
    return { ab: a.ability, auto: bool(a.auto, 'spawn.abilities.' + i + '.auto'), next: 0 };
  });
  const reactions = spec.reactions.map((a, i) => {
    if (!a || Object.keys(a).some(k => k !== 'on' && k !== 'ability')) bad('spawn.reactions.' + i, 'on/ability only');
    if (a.on !== 'struck' && a.on !== 'contact') bad('spawn.reactions.' + i, 'struck|contact');
    const p = plans.abilities.get(a.ability);
    if (!p) bad('spawn.reactions.' + i, 'unknown ability ' + a.ability);
    if (p.mode !== 'target' && p.mode !== 'self') bad('spawn.reactions.' + i, 'reaction ability must be target or self mode');
    return { on: a.on, ab: a.ability };
  });
  return { slots, reactions };
}

// ---------- session ----------
export function createL2Session({ catalog, affinity, seed }) {
  requireUint32(seed, 'seed');
  const plans = buildPlans(catalog);
  affinityTable(catalog, affinity);
  const state = {
    v: L2_STATE_VERSION, rulesVersion: catalog.rulesVersion, schemaVersion: catalog.schemaVersion, catalogHash: catalog.contentHash,
    affinity, tick: 0, t: 0, rs: createRng(seed).rs, nextId: 1, seq: 0,
    entities: [], projectiles: [], queue: [], acts: {}, gates: {}, ledger: {},
  };
  return runtime(catalog, plans, state);
}
export function restoreL2Session({ catalog, snapshot }) {
  if (!snapshot || snapshot.v !== L2_STATE_VERSION) bad('snapshot.v', 'unsupported L2 state version');
  if (snapshot.catalogHash !== catalog.contentHash || snapshot.rulesVersion !== catalog.rulesVersion || snapshot.schemaVersion !== catalog.schemaVersion)
    bad('snapshot.catalogHash', 'catalog/rules mismatch; checkpoint not restorable');
  const state = JSON.parse(JSON.stringify(snapshot));
  requireUint32(state.rs, 'snapshot.rs');
  const plans = buildPlans(catalog);
  affinityTable(catalog, state.affinity);
  for (const e of state.entities) {
    for (const s of e.slots) if (!plans.abilities.has(s.ab)) bad('snapshot.slot', 'unknown ability ' + s.ab);
    for (const r of e.reactions) if (!plans.abilities.has(r.ab)) bad('snapshot.reaction', 'unknown ability ' + r.ab);
    for (const s of e.st) if (!plans.effects.has(s.e)) bad('snapshot.status', 'unknown effect ' + s.e);
  }
  for (const a of Object.values(state.acts)) if (!plans.abilities.has(a.ab)) bad('snapshot.act', 'unknown ability ' + a.ab);
  return runtime(catalog, plans, state);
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

  function ensureGrid() {
    if (!gridDirty) return;
    grid.clear(); gridList = [];
    for (const e of state.entities) if (e.alive && e.hittable) { grid.insert(gridList.length, e.x, e.z, e.r); gridList.push(e); }
    gridDirty = false;
  }
  function candidates(minX, minZ, maxX, maxZ) { ensureGrid(); return grid.query(minX, minZ, maxX, maxZ).map(i => gridList[i]); }

  function stats(e) {
    let attack = e.base.attack, attackSpeed = e.base.attackSpeed, moveSpeed = e.base.moveSpeed, canMove = true, canAttack = true;
    for (const s of e.st) {
      const f = effect(s.e), op = f.op;
      if (op.kind === 'stat') {
        const m = Math.max(0, 1 + (op.multiplier - 1) * s.stacks);
        if (op.stat === 'attack') attack *= m; else if (op.stat === 'attackSpeed') attackSpeed *= m; else moveSpeed *= m;
      } else if (op.kind === 'restrict') { if (op.move) canMove = false; if (op.attack) canAttack = false; }
    }
    if (!canMove) moveSpeed = 0;
    return { attack, attackSpeed, moveSpeed, canMove, canAttack: canAttack && attackSpeed > 0 };
  }
  function eligible(team, srcId, filter, e) {
    if (!e || !e.alive || !e.hittable) return false;
    return filter === 'hostile' ? e.team !== team : filter === 'friendly' ? e.team === team : e.id === srcId;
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
      emit({ type: 'port', mode, tgt: rec.id, src: ctx.src, ab: ctx.ab, amount, cause });
      return amount;
    }
    if (!rec.alive) return 0;
    if (mode === 'heal') {
      const applied = Math.min(rec.maxHp - rec.hp, amount);
      if (applied <= 0) return 0;
      rec.hp += applied; credit(ctx.src, ctx.ab, 'healing', applied);
      emit({ type: 'heal', tgt: rec.id, src: ctx.src, ab: ctx.ab, amount: applied, cause });
      return applied;
    }
    const applied = Math.min(rec.hp, amount);
    rec.hp -= applied; credit(ctx.src, ctx.ab, 'damage', applied);
    if (cause === 'status') credit(ctx.src, null, 'statusDamage', applied);
    emit({ type: 'damage', tgt: rec.id, src: ctx.src, ab: ctx.ab, amount: applied, raw: amount, cause });
    if (rec.hp <= 0) kill(rec, ctx, cause);
    return applied;
  }
  function kill(rec, ctx, cause) {
    rec.hp = 0; rec.alive = false; rec.st.length = 0; gridDirty = true;
    credit(ctx.src, ctx.ab, 'kills', 1);
    emit({ type: 'kill', tgt: rec.id, src: ctx.src, ab: ctx.ab, cause });
    // Kill triggers: direct pipeline only (depth 0), apply to a living source, never cascade.
    if (ctx.depth === 0 && ctx.plan && ctx.plan.onKill.length) {
      const src = index.get(ctx.src);
      if (src && src.alive) for (const f of ctx.plan.onKill) applyEffect({ ...ctx, depth: 1 }, f, src);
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
  function amountOf(f, ctx) { const b = f.op.basis; return (b === 'unit' ? ctx.amount : b === 'attack' ? ctx.atk : 1) * f.op.factor; }
  function applyEffect(ctx, f, rec) {
    if (!rec || !rec.alive) return false;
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
        let v = amountOf(f, ctx);
        if (op.mode === 'damage') v *= AFF[ctx.at][rec.defense];
        if (f.duration !== null) addStatus(rec, f, ctx, v); else changeHp(rec, op.mode, v, ctx, 'hit');
        break;
      }
      case 'stat': case 'restrict': addStatus(rec, f, ctx, 0); break;
      case 'displace': {
        if (!rec.displaceable) break;
        const [ux, uz] = unit(rec.x - ctx.ox, rec.z - ctx.oz, ctx.dx, ctx.dz);
        rec.x += ux * op.distance; rec.z += uz * op.distance; gridDirty = true;
        emit({ type: 'displace', tgt: rec.id, src: ctx.src, ab: ctx.ab, x: rec.x, z: rec.z });
        break;
      }
      case 'execute':
        if (rec.killable && rec.vitals === 'hp') changeHp(rec, 'damage', rec.hp, ctx, 'execute');
        break;
    }
    if (gate) state.gates[gate] = state.t + f.cooldown;
    return true;
  }
  function addStatus(rec, f, ctx, amt) {
    const s = rec.st.find(x => x.e === f.id);
    const until = state.t + f.duration;
    if (s) {
      if (f.policy === 'ignore') return;
      if (f.policy === 'stack') s.stacks = Math.min(f.max, s.stacks + 1);
      s.until = until; s.amt = amt; s.src = ctx.src; s.ab = ctx.ab; s.at = ctx.at;
      emit({ type: 'status', op: f.policy, tgt: rec.id, src: ctx.src, effect: f.id, stacks: s.stacks });
      return;
    }
    rec.st.push({ e: f.id, src: ctx.src, ab: ctx.ab, at: ctx.at, amt, stacks: 1, until, next: f.interval !== null ? state.t + f.interval : null });
    emit({ type: 'status', op: 'apply', tgt: rec.id, src: ctx.src, effect: f.id, stacks: 1 });
  }
  function tickStatuses() {
    for (const e of state.entities) {
      if (!e.alive || !e.st.length) continue;
      for (let i = 0; i < e.st.length && e.alive; i++) {
        const s = e.st[i], f = effect(s.e);
        while (e.alive && s.next !== null && s.next <= s.until + EPS && s.next <= state.t + EPS) {
          s.next += f.interval;
          changeHp(e, f.op.mode, s.amt * s.stacks, { src: s.src, ab: s.ab, at: s.at, act: null, plan: null, depth: 1 }, 'status');
        }
      }
      if (!e.alive) continue;
      const keep = [];
      for (const s of e.st) {
        if (s.until > state.t + EPS) keep.push(s);
        else emit({ type: 'status', op: 'expire', tgt: e.id, effect: s.e });
      }
      if (keep.length !== e.st.length) e.st = keep;
    }
  }

  // ----- activation → shots → delivery → hit -----
  function release(act) { if (--act.live === 0) delete state.acts[act.id]; }
  function inRange(src, p, e) { return Math.hypot(e.x - src.x, e.z - src.z) <= p.range + e.r; }
  function autoAim(src, p) {
    const R = p.range, fz = facing(src);
    const list = candidates(src.x - R, src.z - R, src.x + R, src.z + R);
    let best = null, bestKey = null;
    for (const e of list) {
      if (!eligible(src.team, src.id, p.filter, e) || !inRange(src, p, e)) continue;
      if (p.mode === 'forward' && (e.z - src.z) * fz < 0) continue;
      const dist = Math.hypot(e.x - src.x, e.z - src.z);
      let key;
      if (p.select === 'mostInjured') { if (e.vitals !== 'hp' || e.hp >= e.maxHp) continue; key = [e.hp / e.maxHp, dist, e.id]; }
      else key = [dist, e.id];
      if (!best || key[0] < bestKey[0] || (key[0] === bestKey[0] && (key[1] < bestKey[1] || (key[1] === bestKey[1] && key[2] < bestKey[2])))) { best = e; bestKey = key; }
    }
    if (!best) return null;
    if (p.mode === 'target') return { targetId: best.id };
    if (p.mode === 'point') return { x: best.x, z: best.z };
    return {};
  }
  function activate(src, p, aim, depth) {
    const st = stats(src), fz = facing(src);
    let dx = 0, dz = fz, px = src.x, pz = src.z, tgt = null;
    if (p.mode === 'target') { const e = index.get(aim.targetId); tgt = e.id; px = e.x; pz = e.z; [dx, dz] = unit(px - src.x, pz - src.z, 0, fz); }
    else if (p.mode === 'point') { px = aim.x; pz = aim.z; [dx, dz] = unit(px - src.x, pz - src.z, 0, fz); }
    const act = { id: state.nextId++, src: src.id, ab: p.id, team: src.team, at: p.attackType, atk: st.attack, unit: (st.attack * p.coef) / p.units, dx, dz, px, pz, tgt, cnt: {}, live: 1, depth };
    state.acts[act.id] = act;
    credit(src.id, p.id, 'activations', 1);
    emit({ type: 'activate', src: src.id, ab: p.id, act: act.id, depth });
    const ctx = ctxOf(act, p, act.unit, src.x, src.z, dx, dz);
    for (const f of p.onActivation) applyEffect(ctx, f, src);
    shot(act, p);
    for (let k = 1; k < p.burst; k++) { state.queue.push({ at: state.t + k * p.burstInterval, seq: state.seq++, kind: 'shot', act: act.id }); act.live++; }
    release(act);
    return act.id;
  }
  function ctxOf(act, p, amount, ox, oz, dx, dz) {
    return { act, plan: p, src: act.src, ab: act.ab, at: act.at, atk: act.atk, amount, ox, oz, dx, dz, depth: act.depth };
  }
  function shapeOrigin(act, p, src) {
    if (p.shape.kind !== 'circle') return [src.x, src.z];
    if (p.mode === 'self') return [src.x, src.z];
    if (p.mode === 'target') { const e = index.get(act.tgt); return e && e.alive ? [e.x, e.z] : [act.px, act.pz]; }
    return [act.px, act.pz];
  }
  function shot(act, p) {
    const src = index.get(act.src);
    if (!src || !src.alive || !stats(src).canAttack) return; // pending burst shots cancel
    const d = p.delivery;
    for (let i = 0; i < p.volley; i++) {
      const [dx, dz] = rotate(act.dx, act.dz, fanAngle(i, p.volley, p.spread));
      credit(src.id, null, 'shots', 1);
      if (d.kind === 'projectile') {
        state.projectiles.push({ id: state.nextId++, act: act.id, ab: p.id, src: src.id, team: src.team, x: src.x, z: src.z, dx, dz, left: d.maxDistance, dmg: act.unit, pierce: d.pierce, hits: [] });
        act.live++;
        const ctx = ctxOf(act, p, act.unit, src.x, src.z, dx, dz);
        for (const f of p.onProjectile) applyEffect(ctx, f, src);
      } else if (d.kind === 'instant') {
        const [ox, oz] = shapeOrigin(act, p, src);
        applyShape(act, p, ox, oz, dx, dz, act.unit);
      } else {
        const fixed = d.anchor === 'fixed', [ox, oz] = fixed ? shapeOrigin(act, p, src) : [0, 0];
        for (let k = 0; k < d.pulses; k++) {
          const item = { at: state.t + d.delay + k * d.interval, seq: state.seq++, kind: 'pulse', act: act.id, fixed, ox, oz, dx, dz };
          act.live++;
          if (item.at <= state.t + EPS) runPulse(item, act, p); else state.queue.push(item);
        }
      }
    }
  }
  function runPulse(item, act, p) {
    let { ox, oz } = item;
    if (!item.fixed) {
      const src = index.get(act.src);
      if (!src || !src.alive) { release(act); return; }
      [ox, oz] = shapeOrigin(act, p, src);
    }
    applyShape(act, p, ox, oz, item.dx, item.dz, act.unit);
    release(act);
  }
  function applyShape(act, p, ox, oz, dx, dz, amount) {
    const sh = p.shape;
    if (sh.kind === 'single') { const e = index.get(act.tgt); if (e) hitTarget(act, p, e, amount, ox, oz, dx, dz); return; }
    let box;
    if (sh.kind === 'line') {
      const ex = ox + dx * sh.length, ez = oz + dz * sh.length, w = sh.width / 2;
      box = [Math.min(ox, ex) - w, Math.min(oz, ez) - w, Math.max(ox, ex) + w, Math.max(oz, ez) + w];
    } else box = [ox - sh.radius, oz - sh.radius, ox + sh.radius, oz + sh.radius];
    const hits = [];
    for (const e of candidates(box[0], box[1], box[2], box[3])) {
      if (!eligible(act.team, act.src, p.filter, e)) continue;
      const inside = sh.kind === 'circle' ? inCircle(ox, oz, sh.radius, e) : sh.kind === 'line' ? inLine(ox, oz, dx, dz, sh.length, sh.width, e) : inCone(ox, oz, dx, dz, sh.radius, sh.angleDeg, e);
      if (inside) hits.push([Math.hypot(e.x - ox, e.z - oz), e]);
    }
    hits.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id);
    for (let i = 0; i < hits.length && i < sh.maxTargets; i++) hitTarget(act, p, hits[i][1], amount, ox, oz, dx, dz);
  }
  function hitTarget(act, p, e, amount, ox, oz, dx, dz) {
    if (!eligible(act.team, act.src, p.filter, e)) return false;
    const hostile = p.filter === 'hostile';
    credit(act.src, act.ab, 'hits', 1);
    if (hostile) emit({ type: 'hit', tgt: e.id, src: act.src, ab: act.ab, act: act.id, amount });
    const ctx = ctxOf(act, p, amount, ox, oz, dx, dz);
    const src = index.get(act.src);
    for (const f of p.onHit) applyEffect(ctx, f, f.to === 'target' ? e : src);
    if (hostile && act.depth === 0 && e.alive) for (const r of e.reactions) if (r.on === 'struck') react(e, r, act.src);
    return true;
  }
  function react(owner, r, otherId) {
    const p = plan(r.ab), other = index.get(otherId), st = stats(owner);
    if (!owner.alive || !st.canAttack) return;
    if (p.mode === 'target' && !eligible(owner.team, owner.id, p.filter, other)) return;
    const key = 'r|' + owner.id + '|' + p.id + '|' + otherId;
    if ((state.gates[key] ?? -1) > state.t + EPS) return;
    state.gates[key] = state.t + p.period / st.attackSpeed;
    activate(owner, p, p.mode === 'target' ? { targetId: otherId } : {}, 1);
  }
  function moveProjectiles() {
    const n = state.projectiles.length;
    let removed = false;
    for (let i = 0; i < n; i++) {
      const pr = state.projectiles[i], act = state.acts[pr.act], p = plan(pr.ab), d = p.delivery;
      const step = Math.min(d.speed * DT, pr.left), x1 = pr.x + pr.dx * step, z1 = pr.z + pr.dz * step, rr = d.radius;
      const hits = [];
      for (const e of candidates(Math.min(pr.x, x1) - rr, Math.min(pr.z, z1) - rr, Math.max(pr.x, x1) + rr, Math.max(pr.z, z1) + rr)) {
        if (!eligible(pr.team, pr.src, p.filter, e) || pr.hits.includes(e.id)) continue;
        const s = sweepCircle(pr.x, pr.z, x1, z1, e.x, e.z, e.r + rr);
        if (s >= 0) hits.push([s, e]);
      }
      hits.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id);
      let done = false;
      for (const [s, e] of hits) {
        const cx = pr.x + (x1 - pr.x) * s, cz = pr.z + (z1 - pr.z) * s;
        if (p.shape.kind === 'circle') { applyShape(act, p, cx, cz, pr.dx, pr.dz, pr.dmg); done = true; break; }
        if (!hitTarget(act, p, e, pr.dmg, cx, cz, pr.dx, pr.dz)) continue;
        pr.hits.push(e.id); pr.pierce--; pr.dmg *= d.retain;
        if (pr.pierce === 0) { done = true; break; }
      }
      if (!done) { pr.x = x1; pr.z = z1; pr.left -= step; if (pr.left <= EPS) { done = true; emit({ type: 'expire', proj: pr.id, src: pr.src, ab: pr.ab }); } }
      if (done) { pr.dead = true; removed = true; release(act); }
    }
    if (removed) state.projectiles = state.projectiles.filter(pr => !pr.dead);
  }
  function runQueue() {
    if (!state.queue.length) return;
    const due = [], rest = [];
    for (const q of state.queue) (q.at <= state.t + EPS ? due : rest).push(q);
    if (!due.length) return;
    state.queue = rest;
    due.sort((a, b) => a.at - b.at || a.seq - b.seq);
    for (const q of due) {
      const act = state.acts[q.act], p = plan(act.ab);
      if (q.kind === 'shot') { shot(act, p); release(act); } else runPulse(q, act, p);
    }
  }
  function autoFire() {
    for (const e of state.entities) {
      if (!e.alive || !e.slots.length) continue;
      for (const slot of e.slots) {
        if (!e.alive || !slot.auto || slot.next > state.t + EPS) continue;
        const st = stats(e);
        if (!st.canAttack) break;
        const p = plan(slot.ab), aim = autoAim(e, p);
        if (!aim) continue;
        activate(e, p, aim, 0);
        const period = p.period / st.attackSpeed;
        slot.next = slot.next + period > state.t ? slot.next + period : state.t + period;
      }
    }
  }
  function contacts() {
    for (const e of state.entities) {
      if (!e.alive || !e.reactions.some(r => r.on === 'contact')) continue;
      const others = candidates(e.x - e.r, e.z - e.r, e.x + e.r, e.z + e.r)
        .filter(o => o.alive && o.hittable && o.team !== e.team && Math.hypot(o.x - e.x, o.z - e.z) <= o.r + e.r)
        .sort((a, b) => a.id - b.id);
      for (const o of others) for (const r of e.reactions) if (r.on === 'contact' && e.alive) react(e, r, o.id);
    }
  }

  // ----- external owner commands (synchronous, between steps) -----
  function need(id) { const e = index.get(id); if (!e) bad('id', 'unknown entity ' + id); return e; }
  const api = {
    spawn(spec) {
      const { slots, reactions } = admitSpawn(spec, plans);
      const e = { id: state.nextId++, label: spec.label, team: spec.team, defense: spec.defense, vitals: spec.vitals,
        hp: spec.vitals === 'hp' ? spec.hp : null, maxHp: spec.vitals === 'hp' ? spec.maxHp : null,
        x: spec.x, z: spec.z, r: spec.r, base: { attack: spec.attack, attackSpeed: spec.attackSpeed, moveSpeed: spec.moveSpeed },
        alive: true, hittable: spec.hittable, killable: spec.killable, displaceable: spec.displaceable, slots, reactions, st: [] };
      state.entities.push(e); index.set(e.id, e); gridDirty = true;
      state.ledger[e.id] = { label: e.label, activations: 0, shots: 0, hits: 0, damage: 0, healing: 0, kills: 0, portDamage: 0, portHealing: 0, statusDamage: 0, byAbility: {} };
      return e.id;
    },
    remove(id) { const e = need(id); e.alive = false; e.st.length = 0; state.entities = state.entities.filter(x => x !== e); index.delete(id); gridDirty = true; emit({ type: 'remove', tgt: id }); },
    place(id, x, z) { const e = need(id); e.x = coord(x, 'x'); e.z = coord(z, 'z'); gridDirty = true; },
    setBase(id, patch) {
      const e = need(id);
      for (const k of Object.keys(patch)) { if (!own(e.base, k)) bad('base.' + k, 'unknown stat'); nonneg(patch[k], 'base.' + k); }
      Object.assign(e.base, patch);
    },
    setHittable(id, v) { need(id).hittable = bool(v, 'hittable'); gridDirty = true; },
    /** Manual activation now. Rejections return a reason and change nothing. */
    activate(id, abilityId, aim) {
      const e = index.get(id);
      if (!e || !e.alive) return { ok: false, reason: 'dead' };
      const slot = e.slots.find(s => s.ab === abilityId);
      if (!slot) return { ok: false, reason: 'unknown-ability' };
      const st = stats(e);
      if (!st.canAttack) return { ok: false, reason: 'restricted' };
      if (slot.next > state.t + EPS) return { ok: false, reason: 'cooldown' };
      const p = plan(abilityId);
      let a = {};
      if (p.mode === 'target') {
        const t = index.get(aim?.targetId);
        if (!eligible(e.team, e.id, p.filter, t)) return { ok: false, reason: 'invalid-aim' };
        if (!inRange(e, p, t)) return { ok: false, reason: 'out-of-range' };
        a = { targetId: t.id };
      } else if (p.mode === 'point') {
        if (!aim || !Number.isFinite(aim.x) || !Number.isFinite(aim.z)) return { ok: false, reason: 'invalid-aim' };
        if (Math.hypot(aim.x - e.x, aim.z - e.z) > p.range) return { ok: false, reason: 'out-of-range' };
        a = { x: aim.x, z: aim.z };
      } else if (aim !== undefined && aim !== null) return { ok: false, reason: 'invalid-aim' };
      const act = activate(e, p, a, 0);
      slot.next = state.t + p.period / st.attackSpeed;
      return { ok: true, act };
    },
    /** One fixed step (kernel DT). Order: clock, statuses, scheduled shots/pulses, auto activations, projectiles, contacts, cleanup. */
    step() {
      state.tick++; state.t += DT;
      tickStatuses();
      runQueue();
      autoFire();
      moveProjectiles();
      contacts();
      if (state.entities.some(e => !e.alive)) {
        state.entities = state.entities.filter(e => { if (!e.alive) index.delete(e.id); return e.alive; });
        gridDirty = true;
      }
      if (state.tick % GATE_PRUNE_TICKS === 0) for (const k of Object.keys(state.gates)) if (state.gates[k] <= state.t + EPS) delete state.gates[k];
    },
    drainEvents() { const out = events; events = []; return out; },
    // ----- read-only queries (detached copies) -----
    get tick() { return state.tick; },
    get time() { return state.t; },
    ids() { return state.entities.map(e => e.id); },
    entity(id) {
      const e = index.get(id); if (!e) return undefined;
      const s = stats(e);
      return Object.freeze({ id: e.id, label: e.label, team: e.team, defense: e.defense, vitals: e.vitals, hp: e.hp, maxHp: e.maxHp, x: e.x, z: e.z, r: e.r,
        alive: e.alive, hittable: e.hittable, killable: e.killable, attack: s.attack, attackSpeed: s.attackSpeed, moveSpeed: s.moveSpeed, canMove: s.canMove, canAttack: s.canAttack,
        statuses: Object.freeze(e.st.map(x => Object.freeze({ effect: x.e, stacks: x.stacks, remaining: x.until - state.t }))) });
    },
    projectiles() { return state.projectiles.map(p => Object.freeze({ id: p.id, ab: p.ab, src: p.src, x: p.x, z: p.z, dx: p.dx, dz: p.dz, dmg: p.dmg })); },
    pending() { return state.queue.map(q => Object.freeze({ at: q.at, kind: q.kind, act: q.act, ab: state.acts[q.act].ab })); },
    ledger() { return structuredClone(state.ledger); },
    snapshot() { return JSON.parse(JSON.stringify(state)); },
    digest() { return hash(canonical(JSON.parse(JSON.stringify(state)))).toString(16).padStart(8, '0'); },
  };
  return Object.freeze(api);
}
