// CD-E04/E05-C BD — raid/defence facilities (CD-E03 §7.5, E03-C): 8 kinds from 4 behaviour kinds + data (attack covers
// tower / mg_tower / mortar / lamp; barricade; supply = magazine; restore = bell / infirmary). Facilities are never
// L2-hittable: durability falls only through the BD contact-absorb and breach ledgers (BS loss stages 4/5) and is never
// mirrored in L2 HP. States READY / INACTIVE / BROKEN. A break stops attacks and support and removes the L2 source, so
// its source-bound schedules and pulses end; fired shots and fixed areas keep their activation snapshot. Heals go through
// the BS gain path ('facility', ledger healed) and only return eligible losses (real - pooled), deducted once.
// Owns `state.raidFac` only. No content-ID branches. No boss/facility damage budget (abolished in E05).
import { pickTarget } from './targeting.js';
import { finiteProduct } from './content.js';

/** Level scales (legacy facilities.js): durability 1 + 0.3(lv - 1); attack / heal amount 1 + 0.25(lv - 1). */
export const durScale = lv => 1 + 0.3 * (lv - 1);
export const powerScale = lv => 1 + 0.25 * (lv - 1);
export const MAX_FAC_LEVEL = 10;
const kindOf = d => d.behavior?.kind ?? 'attack';

export function createRaidFac() { return { list: [], eligible: 0, marks: {} }; }
function spawnBody(ctx, f) {
  const d = ctx.def(f.def);
  const l2 = ctx.l2.spawn({ label: 'facility', team: 'ally', defense: 'building', vitals: 'port', portAffinity: 'none', x: f.x, z: f.z, r: 0.5,
    attack: f.atk, attackSpeed: 1, moveSpeed: 0, killable: false, displaceable: false, hittable: false, guidance: 'none',
    abilities: [{ ability: d.ability, auto: false }], reactions: [] });
  ctx.link(l2, { role: 'facility:' + d.label, def: f.def, kind: 'facility', id: f.id });
  f.l2 = l2;
}
const attackOf = (ctx, f) => finiteProduct([ctx.def(f.def).attack * powerScale(f.lv), ...ctx.at('facility.attack').map(c => c.v)], 1e15);
/** Creation: one record per loadout entry {def, x, z, level?, active?}. durMax = dur.value (x squad start N for
 *  'troops') x durScale(lv) x facility.dur (whole, at least 1 when the facility has durability). */
export function spawnFacilities(ctx) {
  const start = ctx.def(ctx.cfg.squad).start, t = ctx.st.clock.t;
  ctx.cfg.loadout.facilities.forEach(e => {
    const d = ctx.def(e.def), lv = e.level ?? 1, k = kindOf(d), b = d.behavior ?? {};
    const raw = d.dur ? d.dur.value * (d.dur.per === 'troops' ? start : 1) * durScale(lv) * finiteProduct(ctx.at('facility.dur').map(c => c.v), 100) : 0;
    const durMax = d.dur ? Math.max(1, Math.round(raw)) : 0;
    const f = { id: ctx.newId(), def: e.def, l2: null, x: e.x, z: e.z, lv, state: e.active === false ? 'INACTIVE' : 'READY', dur: durMax, durMax, atk: 0,
      next: k === 'supply' || (k === 'restore' && b.every !== undefined) ? t + (b.every ?? 0) : null, used: false,
      budget: k === 'restore' && b.budget !== undefined ? Math.ceil(b.budget * start * powerScale(lv)) : null,
      c: { damage: 0, absorbed: 0, breach: 0, healed: 0, acts: 0 }, broke: null };
    f.atk = attackOf(ctx, f);
    ctx.st.raidFac.list.push(f);
    if (f.state === 'READY' && d.ability !== undefined) spawnBody(ctx, f);
  });
}
/** Command `facility {index, active}`: READY <-> INACTIVE (a broken facility stays broken). Deactivation removes the
 *  L2 source (its source-bound output ends like a break), activation spawns it ready. */
export function setActive(ctx, index, active) {
  const f = ctx.st.raidFac.list[index];
  if (!f) return 'unknown-facility';
  if (f.state === 'BROKEN') return 'broken';
  const want = active ? 'READY' : 'INACTIVE';
  if (f.state === want) return 'unchanged';
  f.state = want;
  if (active) { f.atk = attackOf(ctx, f); if (ctx.def(f.def).ability !== undefined) spawnBody(ctx, f); }
  else if (f.l2 !== null) { ctx.drop(f.l2); f.l2 = null; }
  return null;
}
function breakFac(ctx, f, why) {
  f.state = 'BROKEN'; f.dur = 0; f.broke = { t: ctx.st.clock.t, why };
  if (f.l2 !== null) { ctx.drop(f.l2); f.l2 = null; }
  ctx.cue({ kind: 'facilityBreak', index: ctx.st.raidFac.list.indexOf(f), why });
}
const hostiles = ctx => {
  const out = [];
  for (const id of ctx.l2.ids()) { const e = ctx.l2.entity(id); if (e.team === 'enemy' && e.alive && e.hittable && e.hp !== null) out.push(e); }
  return out;
};
/** R5: facility.attack refresh (writeBase), mark expiry, then the queue (targets only; nothing spent). attack: closed
 *  policy over living enemies and the boss in range (minRange excluded); markFirst prefers marked targets; self/forward
 *  abilities fire when any enemy is in range. supply: the squad body when its period is due. */
export function pruneMarks(ctx) {
  const rf = ctx.st.raidFac, t = ctx.st.clock.t;
  for (const [id, until] of Object.entries(rf.marks)) { const e = ctx.l2.entity(Number(id)); if (until <= t + 1e-9 || !e || !e.alive) delete rf.marks[id]; }
}
export function queueFacilities(ctx) {
  const rf = ctx.st.raidFac, t = ctx.st.clock.t, q = [], foes = hostiles(ctx);
  pruneMarks(ctx);
  for (const f of rf.list) {
    if (f.state !== 'READY' || f.l2 === null) continue;
    const atk = attackOf(ctx, f);
    if (atk !== f.atk) { f.atk = atk; ctx.l2.setBase(f.l2, { attack: atk }); }
    const d = ctx.def(f.def), k = kindOf(d), a = ctx.content.l2.require('l2ability', d.ability).data, o = ctx.l2.entity(f.l2);
    if (k === 'supply') { if (t + 1e-9 >= f.next) q.push({ kind: 'facility', src: f.id, target: ctx.st.forces.body.l2 }); continue; }
    if (k !== 'attack') continue;
    const range = a.range.value, minR = d.behavior?.minRange ?? 0;
    let cands = foes.filter(e => (!a.targetLabels || a.targetLabels.includes(e.label)) && Math.hypot(e.x - o.x, e.z - o.z) >= minR);
    if (a.targeting.mode === 'self' || a.targeting.mode === 'forward') {
      if (pickTarget(o, cands, range, 'nearest')) q.push({ kind: 'facility', src: f.id, target: null });
      continue;
    }
    if (d.behavior?.markFirst) { const m = cands.filter(e => rf.marks[e.id] !== undefined && pickTarget(o, [e], range, 'nearest')); if (m.length) cands = m; }
    const tg = pickTarget(o, cands, range, d.select);
    if (tg) q.push({ kind: 'facility', src: f.id, target: tg.id, x: tg.x, z: tg.z });
  }
  return q;
}
/** R6b (first in the allied order): activations; a mark is set on an accepted marking shot; supply advances its clock
 *  only when accepted (a refusal retries next tick and spends nothing). */
export function runFacilities(ctx, q) {
  const rf = ctx.st.raidFac, out = [], t = ctx.st.clock.t;
  for (const item of q) {
    const f = rf.list.find(x => x.id === item.src);
    if (!f || f.state !== 'READY' || f.l2 === null) { out.push({ ...item, ok: false, reason: 'removed' }); continue; }
    const d = ctx.def(f.def), mode = ctx.content.l2.require('l2ability', d.ability).data.targeting.mode;
    const aim = mode === 'target' ? { targetId: item.target } : mode === 'point' ? { x: item.x, z: item.z } : undefined;
    const r = ctx.l2.activate(f.l2, d.ability, aim);
    out.push({ ...item, ability: d.ability, ...r });
    if (!r.ok) continue;
    f.c.acts++;
    if (kindOf(d) === 'supply') f.next = t + d.behavior.every;
    else if (d.behavior?.mark && item.target !== null) rf.marks[item.target] = t + d.behavior.mark;
  }
  return out;
}
/** R5 after the BS periodic heal: restore facilities return eligible losses through the BS gain path. bell (below):
 *  once, when N <= ceil(start x below); infirmary (every): each period within its budget. want = min(ceil(frac x start x
 *  powerScale), eligible, budget); the eligible ledger and the budget lose exactly what was healed (cap / wipe aware). */
export function restoreTick(ctx, gain) {
  const rf = ctx.st.raidFac, sq = ctx.st.squad, start = ctx.def(ctx.cfg.squad).start, t = ctx.st.clock.t, out = [];
  for (const f of rf.list) {
    if (f.state !== 'READY') continue;
    const d = ctx.def(f.def);
    if (kindOf(d) !== 'restore' || sq.wiped) continue;
    const b = d.behavior;
    if (b.below !== undefined) { if (f.used || sq.n > Math.ceil(start * b.below)) continue; }
    else { if (t + 1e-9 < f.next) continue; f.next = t + b.every; }
    const want = Math.min(Math.ceil(b.frac * start * powerScale(f.lv)), rf.eligible, f.budget ?? Infinity);
    if (!(want > 0)) continue;
    const healed = gain(want);
    rf.eligible -= healed; f.c.healed += healed; f.c.acts++;
    if (f.budget !== null) f.budget -= healed;
    if (b.below !== undefined && healed > 0) f.used = true;
    out.push({ kind: 'facilityHeal', index: rf.list.indexOf(f), n: healed });
  }
  return out;
}
/** BS loss stage 4 (§7.1): a contact unit's whole soldiers k first meet READY barricades in loadout order (each absorbs
 *  up to its durability; 0 -> BROKEN); the rest reaches the squad (0 <= k' <= k). A breach (k' > 0 from a contact) costs
 *  the nearest breachable READY facility (|dx| to the unit source, then loadout order) min(k', durability); the squad
 *  still takes k'. Arithmetic on BD state plus the break removal. */
export function absorbLoss(ctx, unit, k) {
  if (!unit.contact || !(k > 0)) return k;
  const list = ctx.st.raidFac.list;
  for (const f of list) {
    if (k <= 0) break;
    if (f.state !== 'READY' || kindOf(ctx.def(f.def)) !== 'barricade' || f.dur <= 0) continue;
    const take = Math.min(k, f.dur);
    f.dur -= take; f.c.absorbed += take; k -= take;
    if (f.dur <= 0) breakFac(ctx, f, 'absorb');
  }
  if (k > 0) {
    let best = null;
    for (const f of list) {
      const d = ctx.def(f.def);
      if (f.state !== 'READY' || !d.breach || f.dur <= 0 || kindOf(d) === 'barricade') continue;
      if (!best || Math.abs(f.x - unit.x) < Math.abs(best.x - unit.x)) best = f;
    }
    if (best) {
      const cost = Math.min(k, best.dur);
      best.dur -= cost; best.c.breach += cost;
      if (best.dur <= 0) breakFac(ctx, best, 'breach');
    }
  }
  return Math.max(0, k);
}
/** BS loss stage 5: real loss `real`, of which `pooled` entered the recovery pool. The heal-eligible ledger keeps only
 *  the part the pool cannot return (real - pooled), so bell/infirmary and port heal never return the same soldier twice;
 *  causes listed in a restore facility's `exclude` never become eligible. */
export function onSquadLoss(ctx, unit, real, pooled) {
  const rf = ctx.st.raidFac;
  if (!rf.list.length || !(real - pooled > 0)) return;
  for (const f of rf.list) if ((ctx.def(f.def).behavior?.exclude ?? []).includes(unit.cause)) return;
  rf.eligible += real - pooled;
}
/** Damage credit of a facility source (registry record of the damage event's source). */
export function credit(ctx, rec, amount) {
  const f = ctx.st.raidFac.list.find(x => x.id === rec.id);
  if (f) f.c.damage += amount;
}
export function resultOf(ctx) {
  return ctx.st.raidFac.list.map(f => ({ def: f.def, lv: f.lv, state: f.state, dur: f.dur, durMax: f.durMax, broke: f.broke, ...f.c }));
}
