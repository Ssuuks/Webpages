// CD-E04 BE — enemy spawn window, walking intent, contact detection, boss phase (S2 -> S8 -> S1) and fixed-point
// patterns with telegraphs (CD-E03 §6.2, §6.10, §6.14.4, §7.4). Owns `state.foes` only. HP and active positions are
// L2's: BE reads entity queries each tick and keeps no copy. No content-ID branches; labels are opaque role tails.
import { DT } from '../kernel/contracts.js';
import { hitHalf, SQUAD_DEPTH, touches } from './geometry.js';
import { rowCircles } from './l2/geometry.js';
import { admitSwap } from './content.js';

export function createFoes() { return { next: 0, active: [], boss: null }; }
const shapeOfBody = (hx, hz, k) => { const c = rowCircles(hx, hz, k); return c.length === 1 ? { r: c[0].r } : { circles: c }; };

/** R4: dormant -> active when inside [squad.z - back, squad.z + ahead]. Dormant foes never touch L2. */
export function spawnWindow(ctx) {
  const list = ctx.stage.foes, fs = ctx.st.foes, sz = ctx.st.squad.z, w = ctx.stage.window;
  while (fs.next < list.length && list[fs.next].z <= sz + w.ahead) {
    const row = list[fs.next++];
    if (row.z < sz - w.back) continue;
    const d = ctx.def(row.def);
    const l2 = ctx.l2.spawn({ label: 'foe', team: 'enemy', defense: d.defense, vitals: 'hp', hp: d.hp, maxHp: d.hp, x: row.x, z: row.z, r: d.r,
      attack: d.attack, attackSpeed: 1, moveSpeed: d.speed, killable: true, displaceable: true, hittable: true, guidance: 'full',
      abilities: [{ ability: d.contact.ability, auto: false }, ...(d.abilities ?? []).map(ability => ({ ability, auto: true }))], reactions: [] });
    const id = ctx.newId();
    ctx.link(l2, { role: 'foe:' + d.label, def: row.def, kind: 'foe', id });
    fs.active.push({ id, def: row.def, l2, bit: false });
  }
}
/** R4: walk toward the squad (straight -z) at the L2 effective move speed; stunned/rooted foes read 0. */
export function moveFoes(ctx) {
  for (const f of ctx.st.foes.active) {
    const e = ctx.l2.entity(f.l2);
    if (!e || !e.alive || !(e.moveSpeed > 0)) continue;
    ctx.l2.move(f.l2, e.x, e.z - e.moveSpeed * DT);
  }
}
/** R4: body contact with the squad's legacy rectangle (±hitHalf(R), ±0.55R) vs the foe footprint; one bite each. */
export function detectContacts(ctx, R) {
  const sq = ctx.st.squad, hx = hitHalf(R), hz = SQUAD_DEPTH * R, out = [];
  for (const f of ctx.st.foes.active) {
    if (f.bit) continue;
    const e = ctx.l2.entity(f.l2);
    if (!e || !e.alive) continue;
    if (touches(e.x - sq.x, e.z - sq.z, hx, hz, e.r, e.r)) { f.bit = true; out.push({ src: f.l2, ability: ctx.def(f.def).contact.ability, owner: 'foe', id: f.id }); }
  }
  return out;
}
/** After C1: bitten foes are consumed by domain remove (no kill credit). Passed foes leave the window. */
export function consumeAndCull(ctx) {
  const fs = ctx.st.foes, sz = ctx.st.squad.z, back = ctx.stage.window.back;
  for (const f of [...fs.active]) {
    const e = ctx.l2.entity(f.l2);
    if (f.bit || (e && e.z < sz - back)) { fs.active = fs.active.filter(x => x !== f); if (e) ctx.drop(f.l2); }
  }
}
/** L2 kill of an active foe/boss: forget the record (BR moves the registry entry to a tombstone). */
export function onKill(ctx, l2id) {
  const fs = ctx.st.foes;
  if (fs.boss && fs.boss.l2 === l2id) { fs.boss.down = true; return 'boss'; }
  const n = fs.active.length;
  fs.active = fs.active.filter(f => f.l2 !== l2id);
  return fs.active.length !== n ? 'foe' : null;
}

// ---------------- boss ----------------
export function enterArena(ctx, def, x, z) {
  const d = ctx.def(def);
  const l2 = ctx.l2.spawn({ label: 'boss', team: 'enemy', defense: d.defense, vitals: 'hp', hp: d.hp, maxHp: d.hp, x, z, ...shapeOfBody(d.halfX, d.depth, 4),
    attack: d.attack, attackSpeed: 1, moveSpeed: 0, killable: false, displaceable: false, hittable: true, guidance: 'full',
    abilities: d.slots.map(s => ({ ability: s.ability, auto: s.auto })), reactions: [] });
  const id = ctx.newId();
  ctx.link(l2, { role: 'boss:' + d.label, def, kind: 'boss', id });
  ctx.st.foes.boss = { id, def, l2, phase: 0, slots: Object.fromEntries(d.slots.map(s => [s.role, s.ability])), pats: d.patterns.map(p => ctx.st.clock.t + p.every), tele: [], down: false };
}
/** R4: HP-threshold phase (one way; healing never reverts) applies S2 -> S8 -> S1 in one tick; telegraph start. */
export function bossUpdate(ctx) {
  const b = ctx.st.foes.boss;
  if (!b || b.down) return;
  const e = ctx.l2.entity(b.l2);
  if (!e || !e.alive) return;
  const d = ctx.def(b.def);
  while (b.phase < d.phases.length && e.hp / e.maxHp < d.phases[b.phase].below) {
    const ph = d.phases[b.phase++];
    const roleOf = new Map([...Object.entries(b.slots).map(([r, a]) => [a, r]), ...ph.slots.map(s => [s.ability, s.role])]);
    const current = Object.values(b.slots);
    const next = ph.slots.map(s => { const old = b.slots[s.role]; return old !== undefined && old !== s.ability ? { ability: s.ability, auto: s.auto, from: old } : { ability: s.ability, auto: s.auto }; });
    admitSwap(a => roleOf.get(a), current, next);
    ctx.l2.setAbilities(b.l2, { abilities: next, reactions: [] }); // S2
    ctx.l2.setDefense(b.l2, ph.defense); // S8
    ctx.l2.setShape(b.l2, shapeOfBody(d.halfX, ph.depth, 4)); // S1
    b.slots = Object.fromEntries(ph.slots.map(s => [s.role, s.ability]));
    // A telegraph shows the judgement shape of the ability captured at its start (§6.10). If the phase removed that
    // ability, the telegraph is cancelled instead of resolving with another shape (provisional; E05 pattern AI).
    const live = new Set(Object.values(b.slots)), cancelled = b.tele.filter(t => !live.has(t.ability));
    b.tele = b.tele.filter(t => live.has(t.ability));
    ctx.cue({ kind: 'bossPhase', phase: b.phase, cancelled: cancelled.length });
  }
  d.patterns.forEach((p, i) => {
    if (b.slots[p.role] === undefined || ctx.st.clock.t + 1e-9 < b.pats[i]) return;
    b.pats[i] += p.every;
    const sq = ctx.st.squad, ab = b.slots[p.role], data = ctx.content.l2.require('l2ability', ab).data;
    const dx = sq.x - e.x, dz = sq.z - e.z, l = Math.hypot(dx, dz) || 1;
    // Point fixed at telegraph start; the telegraph shape is read from the same ability data the resolution uses.
    b.tele.push({ pat: i, role: p.role, ability: ab, x: sq.x, z: sq.z, dx: dx / l, dz: dz / l, at: ctx.st.clock.t + p.warn, mode: data.targeting.mode });
  });
}
/** R8: resolve telegraphs due this tick while the caster is alive (L2 query). Returns the activation results. */
export function resolvePatterns(ctx) {
  const b = ctx.st.foes.boss, out = [];
  if (!b || !b.tele.length) return out;
  const due = b.tele.filter(t => t.at <= ctx.st.clock.t + 1e-9);
  b.tele = b.tele.filter(t => !due.includes(t));
  const e = ctx.l2.entity(b.l2);
  if (!e || !e.alive) return out;
  for (const t of due) {
    const aim = t.mode === 'point' ? { x: t.x, z: t.z } : t.mode === 'target' ? { targetId: ctx.st.forces.body.l2 } : undefined;
    out.push({ ...ctx.l2.activate(b.l2, t.ability, aim), pat: t.pat });
  }
  return out;
}
