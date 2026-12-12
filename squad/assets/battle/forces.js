// CD-E04 BA — attack sources (body gun, specials, hero), shot-tier profile swap, per-shot attack, target queues
// (CD-E03 §6.3, §6.4, §6.9, §6.15). Owns `state.forces` only; never writes N. L2 is reached through the BR handle.
// Body: one port body (portAffinity 'none'); the shot count is the profile variant (S2 swap with `from`), the per-shot
// attack is shotAttack(N) (independent, nondecreasing). Queue items name a ROLE slot, resolved at R6b (v4.3).
import { DT } from '../kernel/contracts.js';
import { shotAttackOf, shotTierOf, variantId, admitSwap } from './content.js';
import { pickTarget } from './targeting.js';

const companion = { team: 'ally', defense: 'human', vitals: 'port', portAffinity: 'none', attackSpeed: 1, moveSpeed: 0,
  killable: false, displaceable: false, guidance: 'none', reactions: [] };

export function bodyAbility(weapon, n) { return variantId(weapon.template, weapon.shotTable[shotTierOf(weapon, n)].shots); }
export const shotsOf = (weapon, n) => weapon.shotTable[shotTierOf(weapon, n)].shots;

/** Body source. shape = BS squad shape for the current R. */
export function spawnBody(ctx, shape) {
  const sq = ctx.st.squad, sqDef = ctx.def(ctx.cfg.squad), w = ctx.def(sqDef.weapon), n = sq.n;
  const ability = bodyAbility(w, n);
  const l2 = ctx.l2.spawn({ label: 'squad', ...companion, hittable: true, x: sq.x, z: sq.z, ...shape, attack: shotAttackOf(w, n),
    abilities: [{ ability, auto: w.aim === undefined }] });
  const id = ctx.newId();
  ctx.link(l2, { role: 'squad', def: sqDef.weapon, kind: 'body', id });
  ctx.st.forces.body = { id, l2, weapon: sqDef.weapon, tier: shotTierOf(w, n), n };
}
export function spawnSpecial(ctx, order, kind) {
  const d = ctx.def(kind), sq = ctx.st.squad, w = ctx.def(ctx.def(ctx.cfg.squad).weapon);
  const l2 = ctx.l2.spawn({ label: 'special', ...companion, hittable: false, x: sq.x, z: sq.z, r: 0.3, attack: d.attackScale * shotAttackOf(w, sq.n),
    abilities: [{ ability: d.ability, auto: d.policy === 'auto' }] });
  const id = ctx.newId();
  ctx.link(l2, { role: 'special:' + d.label, def: kind, kind: 'special', id });
  ctx.st.forces.sources.push({ id, l2, def: kind, order, n: sq.n });
  return id;
}
export function spawnHero(ctx, kind) {
  const d = ctx.def(kind), sq = ctx.st.squad;
  const l2 = ctx.l2.spawn({ label: 'hero', ...companion, hittable: false, x: sq.x, z: sq.z, r: 0.3, attack: 1, abilities: [{ ability: d.ability, auto: false }] });
  const id = ctx.newId();
  ctx.link(l2, { role: 'hero:' + d.label, def: kind, kind: 'hero', id });
  ctx.st.forces.hero = { id, l2, def: kind, charge: 0, cd: 0, uses: 0 };
}
/** R2: companions follow the squad (BS is the position owner; one-way move). */
export function followSquad(ctx) {
  const { x, z } = ctx.st.squad, f = ctx.st.forces;
  for (const s of [f.body, f.hero, ...f.sources]) if (s) ctx.l2.move(s.l2, x, z);
}
/** Special died/left: remove its source in the same barrier (tombstone keeps attribution, §6.5). */
export function dropSpecial(ctx, order) {
  const f = ctx.st.forces, s = f.sources.find(x => x.order === order);
  if (!s) return;
  f.sources = f.sources.filter(x => x !== s);
  ctx.drop(s.l2);
}
/** R9' / R9: re-inject effective power from the final N at this point. Body tier swap at most once per point
 *  (compares to the tier installed), per-shot attack only when N changed. */
export function refreshPower(ctx) {
  const f = ctx.st.forces, n = ctx.st.squad.n, w = ctx.def(f.body.weapon);
  const tier = shotTierOf(w, n);
  if (tier !== f.body.tier) {
    const from = variantId(w.template, w.shotTable[f.body.tier].shots), to = variantId(w.template, w.shotTable[tier].shots);
    const next = [{ ability: to, auto: w.aim === undefined, from }];
    admitSwap(a => ctx.content.roleTables[f.body.weapon][a], [from], next);
    ctx.l2.setAbilities(f.body.l2, { abilities: next, reactions: [] });
    f.body.tier = tier;
    ctx.cue({ kind: 'swap', tier, shots: w.shotTable[tier].shots, n });
  }
  if (f.body.n !== n) { ctx.l2.setBase(f.body.l2, { attack: shotAttackOf(w, n) }); f.body.n = n; }
  for (const s of f.sources) if (s.n !== n) { ctx.l2.setBase(s.l2, { attack: ctx.def(s.def).attackScale * shotAttackOf(w, n) }); s.n = n; }
}
/** Role slot -> current ability of a source (body: installed tier variant). */
function resolve(ctx, srcId) {
  const f = ctx.st.forces;
  if (f.body && f.body.id === srcId) { const w = ctx.def(f.body.weapon); return { l2: f.body.l2, ability: variantId(w.template, w.shotTable[f.body.tier].shots), range: null }; }
  const s = f.sources.find(x => x.id === srcId);
  return s ? { l2: s.l2, ability: ctx.def(s.def).ability } : null;
}
function hostiles(ctx) {
  const out = [];
  for (const id of ctx.l2.ids()) { const e = ctx.l2.entity(id); if (e.team === 'enemy' && e.alive && e.hittable) out.push(e); }
  return out;
}
/** R5: hero charge, skill input queue, targeted-source queues (role slot + target). No resource is spent here. */
export function queueAllied(ctx, input) {
  const f = ctx.st.forces, q = [];
  if (f.hero) {
    const d = ctx.def(f.hero.def);
    f.hero.charge = Math.min(d.chargeMax, f.hero.charge + d.chargePerSec * DT);
    f.hero.cd = Math.max(0, f.hero.cd - DT);
    if (input?.skill) q.push({ kind: 'skill', src: f.hero.id });
  }
  const foes = hostiles(ctx), w = ctx.def(f.body.weapon);
  const add = (srcId, l2, ability, policy, role) => {
    const e = ctx.l2.entity(l2), range = ctx.content.l2.require('l2ability', ability).data.range.value;
    const t = pickTarget(e, foes, range, policy);
    if (t) q.push({ kind: 'targeted', src: srcId, role, target: t.id });
  };
  if (w.aim !== undefined) add(f.body.id, f.body.l2, variantId(w.template, w.shotTable[f.body.tier].shots), w.aim, w.role);
  for (const s of [...f.sources].sort((a, b) => a.id - b.id)) { const d = ctx.def(s.def); if (d.policy === 'targeted') add(s.id, s.l2, d.ability, d.select, d.role); }
  return q;
}
/** R6b (skill then targeted, source id order). Rejections spend nothing. Returns activation results for cues/tests. */
export function runAllied(ctx, queue) {
  const f = ctx.st.forces, out = [];
  for (const item of queue.filter(x => x.kind === 'skill')) {
    const h = f.hero;
    if (!h || h.id !== item.src) continue;
    const d = ctx.def(h.def);
    if (h.charge < d.cost || h.cd > 0) { out.push({ ...item, ok: false, reason: 'resource' }); continue; }
    const mode = ctx.content.l2.require('l2ability', d.ability).data.targeting.mode;
    let aim;
    if (mode === 'target') { const t = pickTarget(ctx.l2.entity(h.l2), hostiles(ctx), ctx.content.l2.require('l2ability', d.ability).data.range.value, 'nearest'); if (!t) { out.push({ ...item, ok: false, reason: 'no-target' }); continue; } aim = { targetId: t.id }; }
    const r = ctx.l2.activate(h.l2, d.ability, aim);
    if (r.ok) { h.charge -= d.cost; h.cd = d.cd; h.uses++; }
    out.push({ ...item, ...r });
  }
  for (const item of queue.filter(x => x.kind === 'targeted').sort((a, b) => a.src - b.src)) {
    const s = resolve(ctx, item.src);
    if (!s) { out.push({ ...item, ok: false, reason: 'removed' }); continue; }
    const r = ctx.l2.activate(s.l2, s.ability, { targetId: item.target });
    out.push({ ...item, ability: s.ability, ...r });
  }
  return out;
}
