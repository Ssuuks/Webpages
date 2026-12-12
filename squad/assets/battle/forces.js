// CD-E04/E05-A BA — attack sources (body gun, specials, hero, supports), ability assembly (profile x shot tier + S3
// riders + setBase), target queues and kit casts (CD-E03 §6.3, §6.4, §6.9, §6.15, §7.2). Owns `state.forces` only;
// never writes N (kit troop/recruit actions go back through BR -> BS). L2 is reached through the BR handle.
// Assembly is one function, sync(): the desired (ability, riders, attack, attackSpeed) of every source is derived from
// N, the roster levels and the active modifiers, and only differences are written (S2 `from` keeps the cooldown, flying
// shots keep their activation snapshot). BR calls it once at R9' and R9 and after a command, so a body tier swaps at
// most once per point. Queue items name a ROLE slot, resolved at R6b (v4.3). No content-ID branches.
import { DT } from '../kernel/contracts.js';
import { shotAttackOf, shotTierOf, variantId, admitSwap, profileTemplate, specialLevel, kitAbilities, kitActions, riderApplies } from './content.js';
import { MAX_RIDERS } from './l2/contracts.js';
import { pickTarget } from './targeting.js';

const companion = { team: 'ally', defense: 'human', vitals: 'port', portAffinity: 'none', attackSpeed: 1, moveSpeed: 0,
  killable: false, displaceable: false, guidance: 'none', reactions: [] };

export const shotsOf = (weapon, n) => weapon.shotTable[shotTierOf(weapon, n)].shots;
/** Installed body ability for (weapon, profile key, N). */
export function bodyAbility(weapon, n, key = null) { return variantId(profileTemplate(weapon, key), weapon.shotTable[shotTierOf(weapon, n)].shots); }

// ---------- modifier reads (BA contribution points; BR supplies ctx.at(point) in declaration order) ----------
const forKind = (ctx, point, kind) => ctx.at(point).filter(c => c.e.src.includes(kind));
const mul = (ctx, point, kind) => forKind(ctx, point, kind).reduce((m, c) => m * c.v, 1);
/** attack.profile: the first contribution in declaration order whose key the weapon has (else the base template). */
export function profileKey(ctx, weapon) {
  for (const c of ctx.at('attack.profile')) if (weapon.profiles?.some(p => p.key === c.e.key)) return c.e.key;
  return null;
}
/** attack.rider ids for a slot ability of a source kind, declaration order, no duplicate, BC-probed applicability. */
export function ridersFor(ctx, kind, ability) {
  const out = [];
  for (const c of forKind(ctx, 'attack.rider', kind)) if (!out.includes(c.v) && riderApplies(ctx.content.l2, ability, c.v)) out.push(c.v);
  return out;
}

// ---------- spawn ----------
/** Body source. shape = BS squad shape for the current R. */
export function spawnBody(ctx, shape) {
  const sq = ctx.st.squad, sqDef = ctx.def(ctx.cfg.squad), w = ctx.def(sqDef.weapon), n = sq.n;
  const ability = bodyAbility(w, n);
  const l2 = ctx.l2.spawn({ label: 'squad', ...companion, hittable: true, x: sq.x, z: sq.z, ...shape, attack: shotAttackOf(w, n),
    abilities: [{ ability, auto: w.aim === undefined }] });
  const id = ctx.newId();
  ctx.link(l2, { role: 'squad', def: sqDef.weapon, kind: 'body', id });
  ctx.st.forces.body = { id, l2, weapon: sqDef.weapon, tier: shotTierOf(w, n), profile: null, atk: shotAttackOf(w, n), spd: 1 };
}
/** Special source at its roster level (§6.3: attack = levelScale x shotAttack(N), re-injected by sync). */
export function spawnSpecial(ctx, order, kind) {
  const d = ctx.def(kind), sq = ctx.st.squad, lv = sq.sp.find(x => x.order === order)?.lv ?? 1, L = specialLevel(d, lv);
  const w = ctx.def(ctx.st.forces.body?.weapon ?? ctx.def(ctx.cfg.squad).weapon), atk = L.attackScale * shotAttackOf(w, sq.n);
  const l2 = ctx.l2.spawn({ label: 'special', ...companion, hittable: false, x: sq.x, z: sq.z, r: 0.3, attack: atk,
    abilities: [{ ability: L.ability, auto: d.policy === 'auto' }] });
  const id = ctx.newId();
  ctx.link(l2, { role: 'special:' + d.label, def: kind, kind: 'special', id });
  ctx.st.forces.sources.push({ id, l2, def: kind, order, atk, spd: 1 });
  return id;
}
/** Hero (kind 'hero') or support (kind 'support') kit body: one slot per kit ability, all domain-driven (grade C). */
function spawnKit(ctx, def, kind) {
  const d = ctx.def(def), sq = ctx.st.squad;
  const l2 = ctx.l2.spawn({ label: kind, ...companion, hittable: false, x: sq.x, z: sq.z, r: 0.3, attack: 1, abilities: kitAbilities(d).map(ability => ({ ability, auto: false })) });
  const id = ctx.newId();
  ctx.link(l2, { role: kind + ':' + d.label, def, kind, id });
  return { id, l2, def, charge: 0, cd: 0, act: 0, uses: 0, atk: 1, spd: 1 };
}
export function spawnHero(ctx, def) { ctx.st.forces.hero = spawnKit(ctx, def, 'hero'); }
export function spawnSupport(ctx, def) { ctx.st.forces.supports.push(spawnKit(ctx, def, 'support')); }
/** R2: companions follow the squad (BS is the position owner; one-way move). */
export function followSquad(ctx) {
  const { x, z } = ctx.st.squad, f = ctx.st.forces;
  for (const s of [f.body, f.hero, ...f.supports, ...f.sources]) if (s) ctx.l2.move(s.l2, x, z);
}
/** Special died/left: remove its source in the same barrier (tombstone keeps attribution, §6.5). */
export function dropSpecial(ctx, order) {
  const f = ctx.st.forces, s = f.sources.find(x => x.order === order);
  if (!s) return;
  f.sources = f.sources.filter(x => x !== s);
  ctx.drop(s.l2);
}

// ---------- assembly ----------
/** Desired assembly of every source from (N, roster levels, mods). Pure read. */
export function desired(ctx) {
  const f = ctx.st.forces, sq = ctx.st.squad, n = sq.n, w = ctx.def(f.body.weapon), base = shotAttackOf(w, n);
  const key = profileKey(ctx, w), tier = shotTierOf(w, n), ability = bodyAbility(w, n, key);
  const out = { body: { tier, key, slots: [{ ability, auto: w.aim === undefined, riders: ridersFor(ctx, 'body', ability) }], atk: base * mul(ctx, 'attack.mul', 'body'), spd: mul(ctx, 'attack.speed', 'body') }, sources: [], kits: [] };
  for (const s of f.sources) {
    const d = ctx.def(s.def), L = specialLevel(d, sq.sp.find(x => x.order === s.order).lv);
    out.sources.push({ slots: [{ ability: L.ability, auto: d.policy === 'auto', riders: ridersFor(ctx, 'special', L.ability) }], atk: L.attackScale * base * mul(ctx, 'attack.mul', 'special'), spd: mul(ctx, 'attack.speed', 'special') });
  }
  for (const [k, kind] of kitsOf(f)) {
    out.kits.push({ slots: kitAbilities(ctx.def(k.def)).map(a => ({ ability: a, auto: false, riders: ridersFor(ctx, kind, a) })), atk: mul(ctx, 'attack.mul', kind), spd: mul(ctx, 'attack.speed', kind) });
  }
  return out;
}
const kitsOf = f => [...(f.hero ? [[f.hero, 'hero']] : []), ...f.supports.map(s => [s, 'support'])];
/** Every desired slot fits the L2 rider cap (a modifier change that would exceed it is refused before any write). */
export function ridersFit(ctx) {
  const d = desired(ctx);
  return [d.body, ...d.sources, ...d.kits].every(x => x.slots.every(s => s.riders.length <= MAX_RIDERS));
}
const sameRiders = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
/** Write the desired slots of one source: a changed single-slot ability swaps with `from` (cooldown kept); riders only
 *  -> same abilities, new riders. */
function writeSlots(ctx, l2, want, roleOf) {
  const cur = ctx.l2.slots(l2);
  if (cur.length === want.length && cur.every((c, i) => c.ability === want[i].ability && sameRiders(c.riders, want[i].riders))) return false;
  const next = want.map((x, i) => {
    const s = { ability: x.ability, auto: x.auto, riders: x.riders };
    if (want.length === 1 && cur.length === 1 && cur[0].ability !== x.ability) s.from = cur[0].ability;
    return s;
  });
  if (roleOf) admitSwap(roleOf, cur.map(c => c.ability), next);
  ctx.l2.setAbilities(l2, { abilities: next, reactions: [] });
  return true;
}
function writeBase(ctx, rec, want) {
  if (rec.atk !== want.atk) { ctx.l2.setBase(rec.l2, { attack: want.atk }); rec.atk = want.atk; }
  if (rec.spd !== want.spd) { ctx.l2.setBase(rec.l2, { attackSpeed: want.spd }); rec.spd = want.spd; }
}
/** Role of a body ability across every weapon table (a weapon change swaps from the old weapon's ability). */
function roleOfAny(ctx, a) {
  for (const t of Object.values(ctx.content.roleTables)) if (t[a] !== undefined) return t[a];
  return undefined;
}
/** R9' / R9 / after a command: re-inject the assembly. Body tier swap at most once per call (compared to the installed
 *  tier); per-shot attack follows the final N of this point. */
export function sync(ctx) {
  const f = ctx.st.forces, d = desired(ctx);
  const b = f.body, tierChanged = d.body.tier !== b.tier;
  writeSlots(ctx, b.l2, d.body.slots, a => roleOfAny(ctx, a));
  if (tierChanged) { const w = ctx.def(b.weapon); ctx.cue({ kind: 'swap', tier: d.body.tier, shots: w.shotTable[d.body.tier].shots, n: ctx.st.squad.n }); }
  b.tier = d.body.tier; b.profile = d.body.key;
  writeBase(ctx, b, d.body);
  f.sources.forEach((s, i) => { writeSlots(ctx, s.l2, d.sources[i].slots); writeBase(ctx, s, d.sources[i]); });
  kitsOf(f).forEach(([k], i) => { writeSlots(ctx, k.l2, d.kits[i].slots); writeBase(ctx, k, d.kits[i]); });
}
export const refreshPower = sync;

// ---------- queues (R5) and allied activation (R6b) ----------
function resolve(ctx, srcId) {
  const f = ctx.st.forces;
  const s = f.body?.id === srcId ? f.body : f.sources.find(x => x.id === srcId);
  return s ? { l2: s.l2, ability: ctx.l2.slots(s.l2)[0].ability } : null;
}
function hostiles(ctx) {
  const out = [];
  for (const id of ctx.l2.ids()) { const e = ctx.l2.entity(id); if (e.team === 'enemy' && e.alive && e.hittable) out.push(e); }
  return out;
}
const rangeOf = (ctx, ability) => ctx.content.l2.require('l2ability', ability).data.range.value;
/** Activation condition of a kit (§6.9 grade C): resource ready, then the auto condition. */
function ready(k, d) { return k.charge >= d.cost && k.cd <= 0 && k.act <= 0 && (d.uses === undefined || k.uses < d.uses); }
function wantsAuto(ctx, k, d, foes) {
  if (!d.auto || !ready(k, d)) return false;
  if (d.auto.when === 'troopsBelow') return ctx.st.squad.n <= d.auto.frac * ctx.st.squad.peak;
  if (d.auto.when === 'target') {
    const a = kitActions(d).find(x => x.kind === 'l2Activate');
    if (!a) return foes.length > 0;
    return !!pickTarget(ctx.l2.entity(k.l2), foes, rangeOf(ctx, a.ability), a.aim ?? 'nearest');
  }
  return true;
}
/** R5: kit timers (act, cd, charge), skill items (manual input for the hero, auto conditions for any kit), targeted
 *  queues (role slot + target). No resource is spent here. */
export function queueAllied(ctx, input) {
  const f = ctx.st.forces, q = [], foes = hostiles(ctx);
  for (const [k, kind] of kitsOf(f)) {
    const d = ctx.def(k.def);
    k.act = Math.max(0, k.act - DT);
    k.cd = Math.max(0, k.cd - DT);
    if (k.act <= 0) k.charge = Math.min(d.chargeMax, k.charge + d.chargePerSec * DT);
    if ((kind === 'hero' && input?.skill) || wantsAuto(ctx, k, d, foes)) q.push({ kind: 'skill', src: k.id });
  }
  const w = ctx.def(f.body.weapon);
  const add = (srcId, l2, ability, policy, role) => {
    const t = pickTarget(ctx.l2.entity(l2), foes, rangeOf(ctx, ability), policy);
    if (t) q.push({ kind: 'targeted', src: srcId, role, target: t.id });
  };
  if (w.aim !== undefined) add(f.body.id, f.body.l2, ctx.l2.slots(f.body.l2)[0].ability, w.aim, w.role);
  for (const s of [...f.sources].sort((a, b) => a.id - b.id)) { const d = ctx.def(s.def); if (d.policy === 'targeted') add(s.id, s.l2, ctx.l2.slots(s.l2)[0].ability, d.select, d.role); }
  return q;
}
/** One kit cast: resource and use cap, BR domain pre-check, then at most one L2 activation first; an L2 refusal or no
 *  target spends nothing and runs no domain action. Accepted: spend, then domain actions in declared order. */
function cast(ctx, k, item) {
  const d = ctx.def(k.def);
  if (!ready(k, d)) return { ...item, ok: false, reason: 'resource' };
  const actions = kitActions(d), pre = ctx.kitPrecheck(actions);
  if (pre) return { ...item, ok: false, reason: pre };
  let r = { ok: true };
  const a = actions.find(x => x.kind === 'l2Activate');
  if (a) {
    const mode = ctx.content.l2.require('l2ability', a.ability).data.targeting.mode;
    let aim;
    if (mode === 'target' || mode === 'point') {
      const t = pickTarget(ctx.l2.entity(k.l2), hostiles(ctx), rangeOf(ctx, a.ability), a.aim ?? 'nearest');
      if (!t) return { ...item, ok: false, reason: 'no-target' };
      aim = mode === 'target' ? { targetId: t.id } : { x: t.x, z: t.z };
    }
    r = ctx.l2.activate(k.l2, a.ability, aim);
    if (!r.ok) return { ...item, ...r };
  }
  k.charge -= d.cost; k.cd = d.cd; k.act = d.duration ?? 0; k.uses++;
  for (const x of actions) if (x.kind !== 'l2Activate') ctx.kitAction(x, k, d);
  return { ...item, ...r };
}
/** R6b (kit skills in loadout order, then targeted in source id order). Rejections spend nothing. */
export function runAllied(ctx, queue) {
  const f = ctx.st.forces, out = [];
  for (const item of queue.filter(x => x.kind === 'skill')) {
    const k = kitsOf(f).find(([x]) => x.id === item.src)?.[0];
    if (k) out.push(cast(ctx, k, item));
  }
  for (const item of queue.filter(x => x.kind === 'targeted').sort((a, b) => a.src - b.src)) {
    const s = resolve(ctx, item.src);
    if (!s) { out.push({ ...item, ok: false, reason: 'removed' }); continue; }
    const r = ctx.l2.activate(s.l2, s.ability, { targetId: item.target });
    out.push({ ...item, ability: s.ability, ...r });
  }
  return out;
}
