// CD-E04 BF — number gates, field props (destructible obstacles such as drums) in the window, prop contact, death
// payload capture (CD-E03 §6.13, §7.3). Owns `state.field` only. Gate arithmetic goes BF -> BS 'gate' (no combat
// pipeline). Prop positions are static and owned here (placed once), so the death payload has its point.
import { hitHalf, SQUAD_DEPTH, touches } from './geometry.js';
import { rowCircles } from './l2/geometry.js';

export function createField() { return { row: 0, propNext: 0, props: [] }; }

/** R3: rows crossed by the squad this tick, in z order; the cell under the squad x (else the nearest) applies.
 *  Returns the gate operations to apply (BR hands them to BS). */
export function crossGates(ctx, prevZ) {
  const rows = ctx.cfg.stage.rows, fd = ctx.st.field, sq = ctx.st.squad, out = [];
  while (fd.row < rows.length && rows[fd.row].z <= sq.z) {
    const row = rows[fd.row++];
    if (row.z < prevZ - 1e-9) continue;
    let best = null, bd = Infinity;
    for (const c of row.cells) {
      const d = sq.x < c.x0 ? c.x0 - sq.x : sq.x > c.x1 ? sq.x - c.x1 : 0;
      if (d < bd) { best = c; bd = d; }
    }
    if (best) out.push({ op: best.op, value: best.value, z: row.z });
  }
  return out;
}
/** R3: props enter the window as L2 hp bodies (placed, static); passed props are removed (no kill credit). */
export function propWindow(ctx) {
  const list = ctx.cfg.stage.props, fd = ctx.st.field, sz = ctx.st.squad.z, w = ctx.cfg.stage.window;
  while (fd.propNext < list.length && list[fd.propNext].z <= sz + w.ahead) {
    const row = list[fd.propNext++];
    const d = ctx.def(row.def), c = rowCircles(d.halfX, d.halfZ, 4);
    const l2 = ctx.l2.spawn({ label: 'prop', team: 'enemy', defense: d.defense, vitals: 'hp', hp: d.hp, maxHp: d.hp, x: row.x, z: row.z,
      ...(c.length === 1 ? { r: c[0].r } : { circles: c }), attack: d.attack, attackSpeed: 1, moveSpeed: 0, killable: true, displaceable: false,
      hittable: true, guidance: 'none', abilities: d.contact ? [{ ability: d.contact.ability, auto: false }] : [], reactions: [] });
    const id = ctx.newId();
    ctx.link(l2, { role: 'hazard:' + d.label, def: row.def, kind: 'prop', id });
    fd.props.push({ id, def: row.def, l2, x: row.x, z: row.z, bit: false });
  }
}
/** R4: squad rectangle vs prop footprint (legacy touches); one contact each. */
export function detectContacts(ctx, R) {
  const sq = ctx.st.squad, hx = hitHalf(R), hz = SQUAD_DEPTH * R, out = [];
  for (const p of ctx.st.field.props) {
    const d = ctx.def(p.def);
    if (p.bit || !d.contact) continue;
    if (touches(p.x - sq.x, p.z - sq.z, hx, hz, d.halfX, d.halfZ)) { p.bit = true; out.push({ src: p.l2, ability: d.contact.ability, owner: 'prop', id: p.id }); }
  }
  return out;
}
/** After C1: a drum hit by the squad body is removed (contact loss only, no explosion, no kill). Passed props leave. */
export function consumeAndCull(ctx) {
  const fd = ctx.st.field, sz = ctx.st.squad.z, back = ctx.cfg.stage.window.back;
  for (const p of [...fd.props]) if (p.bit || p.z < sz - back) { fd.props = fd.props.filter(x => x !== p); ctx.drop(p.l2); }
}
/** L2 kill of a prop: capture the immutable event payload now (no L2 id inside). creditRole = the destroyer's role. */
export function onKill(ctx, l2id, killerRole) {
  const fd = ctx.st.field, p = fd.props.find(x => x.l2 === l2id);
  if (!p) return null;
  fd.props = fd.props.filter(x => x !== p);
  const d = ctx.def(p.def);
  if (!d.death) return { kind: 'prop' };
  return { kind: 'prop', payload: { kind: d.death.kind, epoch: ctx.st.clock.epoch, x: p.x, z: p.z, team: 'ally', ability: d.death.ability, attack: d.death.attack,
    role: 'hazard:' + d.label, def: p.def, creditRole: killerRole } };
}
