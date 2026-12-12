// CD-E04 BD (minimal) — in-battle facility sources: not hittable (§7.5 E03-C), domain-targeted (grade B), R5 queue and
// R6b first in the allied order. Durability ledgers, absorb/breach, heal ledgers and the 8 kinds are E05.
import { pickTarget } from './targeting.js';

export function spawnFacilities(ctx) {
  for (const f of ctx.cfg.loadout.facilities ?? []) {
    const d = ctx.def(f.def);
    const l2 = ctx.l2.spawn({ label: 'facility', team: 'ally', defense: 'building', vitals: 'port', portAffinity: 'none', x: f.x, z: f.z, r: 0.5,
      attack: d.attack, attackSpeed: 1, moveSpeed: 0, killable: false, displaceable: false, hittable: false, guidance: 'none',
      abilities: [{ ability: d.ability, auto: false }], reactions: [] });
    const id = ctx.newId();
    ctx.link(l2, { role: 'facility:' + d.label, def: f.def, kind: 'facility', id });
    ctx.st.raidFac.list.push({ id, def: f.def, l2 });
  }
}
/** R5: facilities try every tick (L2 cooldown refusal is normal and spends nothing). */
export function queueFacilities(ctx) {
  const q = [], foes = [];
  for (const id of ctx.l2.ids()) { const e = ctx.l2.entity(id); if (e.team === 'enemy' && e.alive && e.hittable) foes.push(e); }
  for (const f of ctx.st.raidFac.list) {
    const d = ctx.def(f.def), range = ctx.content.l2.require('l2ability', d.ability).data.range.value;
    const t = pickTarget(ctx.l2.entity(f.l2), foes, range, d.select);
    if (t) q.push({ kind: 'facility', src: f.id, target: t.id });
  }
  return q;
}
export function runFacilities(ctx, q) {
  const out = [];
  for (const item of q) {
    const f = ctx.st.raidFac.list.find(x => x.id === item.src);
    if (!f) continue;
    out.push({ ...item, ...ctx.l2.activate(f.l2, ctx.def(f.def).ability, { targetId: item.target }) });
  }
  return out;
}
/** BS loss stage 4 link (§7.1, raid only): facilities absorb or let through part of a loss unit's whole soldiers k.
 *  Returns the soldiers that still reach the squad (0..k). E05-A has no absorbing facility: everything passes.
 *  E05-C fills this from the durability/breach ledger of its 8 kinds; it must stay pure arithmetic on BD state. */
export function absorbLoss(ctx, unit, k) { return k; }
/** BS loss stage 5 link: a real loss `real` of which `pooled` entered the recovery pool. E05-C keeps the facility heal
 *  eligibility ledger here (bell/infirmary: eligible losses not already pooled, so no soldier is returned twice). */
export function onSquadLoss(ctx, unit, real, pooled) {}
