// CD-E04/E05-B BF — number gates (incl. shot-changed cells on the separate BS gate path), field props (crates, cages,
// walls, drums, saws, mines, boulders), floor zones (fire / poison fog / floor), dividers with ladder crossings, pads,
// wind, prop contact, telegraphed triggers and death payload capture (CD-E03 §6.13, §7.3). Owns `state.field` only.
// BF owns movement, schedule and contact; L2 owns damage, statuses and zones' effects. Gate arithmetic goes BF -> BS
// 'gate' (no combat pipeline). No content-ID branches: behaviour comes from typed data.
import { DT } from '../kernel/contracts.js';
import { EDGE } from './geometry.js';
import { bodyOverlaps, rowCircles } from './l2/geometry.js';
import { GATE_DEPTH } from './content.js';

/** t0: segment start time (foe rows with `at`); gates: live shot-changed cells; zones: active floor zones; cross:
 *  divider index -> crossings used; drain: 'row:cell' -> value drained from an add cell (thief, fractional);
 *  opened: prop groups already opened (lucky boxes: the other boxes of the group are gone, dormant ones never spawn). */
export function createField(t0 = 0) { return { row: 0, propNext: 0, props: [], stage: null, t0, gateNext: 0, gates: [], zoneNext: 0, zones: [], cross: {}, drain: {}, opened: [] }; }
// Data dimensions: round footprint -> circle; unequal extents -> one AABB (no ID-based routing).
const boxShape=(hx,hz)=>({shapes:[{x:0,z:0,hx,hz}]});
export const fieldShape = (hx,hz,parts) => parts ? {shapes:parts} : hx===hz?{r:hx}:boxShape(hx,hz);
export const gateShape = c => boxShape(Math.max(0.05,(c.x1-c.x0)/2),GATE_DEPTH);
// Preserve the pre-S9 admission ceiling even when one rectangle replaces four circles.
// This is a conservative stage density guard, not the number of runtime collision parts.
function admissionCost(hx,hz,shape) {
  const old=rowCircles(hx,hz,4).length;
  return Math.max(old>1?old:0,shape.shapes?.length??0);
}
export const fieldAdmissionCost = d => admissionCost(d.halfX,d.halfZ,fieldShape(d.halfX,d.halfZ,d.bodyParts));
export const gateAdmissionCost = c => admissionCost(Math.max(0.05,(c.x1-c.x0)/2),GATE_DEPTH,gateShape(c));
const inRange = (list, z) => (list ?? []).filter(w => z >= w.z0 && z <= w.z1);
const sumAt = (ctx, point) => ctx.at(point).reduce((s, c) => s + c.v, 0);

// ---------------- squad lane: pads, wind, dividers ----------------
/** One centre-point, inclusive x/z judgement for forward speed and lateral modifiers. Missing x bounds = full width. */
export function padsAt(ctx) {
  const { x, z } = ctx.st.squad;
  return inRange(ctx.stage.pads, z).filter(p => p.x0 === undefined || (x >= p.x0 && x <= p.x1));
}
export function onPad(ctx) { return padsAt(ctx).length > 0; }
/** Forward speed factor of the pads under the squad (multiply). */
export function forwardMul(ctx) { return padsAt(ctx).reduce((m, p) => m * p.mul, 1); }
/** Lateral wind speed at z (adds). BE reads it for foes; BF applies it to the squad. */
export function windAt(ctx, z) { return inRange(ctx.stage.winds, z).reduce((s, w) => s + w.vx, 0); }
/** R2 after the squad move: wind push, then dividers. A divider [z0, z1] at x keeps the squad on its side; a crossing is
 *  allowed `field.cross` times per divider (ladder; whole, adds). Returns cues. */
export function constrainSquad(ctx, prevX) {
  const sq = ctx.st.squad, fd = ctx.st.field, out = [];
  const w = windAt(ctx, sq.z);
  if (w) { sq.x = Math.max(-EDGE, Math.min(EDGE, sq.x + w * DT)); }
  (ctx.stage.walls ?? []).forEach((wall, i) => {
    if (sq.z < wall.z0 || sq.z > wall.z1) return;
    const a = Math.sign(prevX - wall.x), b = Math.sign(sq.x - wall.x);
    if (!a || a === b) return;
    const allow = Math.floor(sumAt(ctx, 'field.cross') + 1e-9), used = fd.cross[i] ?? 0;
    if (used < allow) { fd.cross[i] = used + 1; out.push({ kind: 'cross', wall: i }); return; }
    sq.x = wall.x + a * 0.01; sq.vx = 0;
    out.push({ kind: 'blocked', wall: i });
  });
  return out;
}

// ---------------- gates ----------------
/** R3: rows within the window spawn their shot-changed cells as hittable port bodies (allied fire changes the value). */
export function gateWindow(ctx) {
  const rows = ctx.stage.rows, fd = ctx.st.field, sz = ctx.st.squad.z, w = ctx.stage.window;
  while (fd.gateNext < rows.length && rows[fd.gateNext].z <= sz + w.ahead) {
    const ri = fd.gateNext++, row = rows[ri];
    if (row.z < sz - w.back || ri < fd.row) continue;
    row.cells.forEach((c, ci) => {
      if (!c.shot) return;
      const l2 = ctx.l2.spawn({ label: 'gate', team: 'enemy', defense: 'building', vitals: 'port', portAffinity: 'l2', x: (c.x0 + c.x1) / 2, z: row.z,
        ...gateShape(c), attack: 0, attackSpeed: 1, moveSpeed: 0, killable: false, displaceable: false,
        hittable: true, guidance: 'none', abilities: [], reactions: [] });
      const id = ctx.newId();
      ctx.link(l2, { role: 'gate:' + c.op, def: null, kind: 'gate', id });
      fd.gates.push({ id, l2, row: ri, cell: ci, v: c.value, acc: 0 });
    });
  }
}
function countGateFlip(ctx,g,before){
  const row=ctx.stage.rows[g.row],c=row.cells[g.cell];
  if(c.value<0&&before<=0&&g.v>0){
    ctx.st.stats.activity.flips++;
    ctx.cue({kind:'gateFlip',row:g.row,cell:g.cell,value:g.v,cap:c.shot.cap,z:row.z});
  }
}
/** Port damage on a gate cell: every `per` damage raises its value by `step` up to `cap` (no carry past the cap). */
export function onPort(ctx, ev) {
  const g = ctx.st.field.gates.find(x => x.l2 === ev.tgt);
  if (!g) return false;
  const s = ctx.stage.rows[g.row].cells[g.cell].shot;
  const before=g.v;
  g.acc += ev.amount;
  // Long endless runs can deal millions in one hit. Bulk-advance before the
  // small ordinary loop, keeping the same cap and fractional remainder.
  const whole=Math.floor(g.acc/s.per);
  if(whole>4096){
    const toCap=Math.max(0,Math.ceil((s.cap-g.v)/s.step)), count=Math.min(whole-1,toCap);
    if(count>0){
      g.acc-=count*s.per;
      g.v=count===toCap?s.cap:g.v+count*s.step;
    }
  }
  while (g.acc >= s.per && (s.step > 0 ? g.v < s.cap : g.v > s.cap)) { g.acc -= s.per; g.v = s.step > 0 ? Math.min(s.cap, g.v + s.step) : Math.max(s.cap, g.v + s.step); }
  if (g.v === s.cap) g.acc = 0;
  countGateFlip(ctx,g,before);
  return true;
}
const dropGates = (ctx, keep) => { const fd = ctx.st.field; for (const g of fd.gates) if (!keep(g)) ctx.drop(g.l2); fd.gates = fd.gates.filter(keep); };
/** R3: rows crossed by the squad this tick, in z order; the cell under the squad x (else the nearest) applies with its
 *  live value. gate.bonus (adds): a positive gate also grants v soldiers through the BS gain path (cause 'rally'). */
export function crossGates(ctx, prevZ) {
  const rows = ctx.stage.rows, fd = ctx.st.field, sq = ctx.st.squad, out = [];
  while (fd.row < rows.length && rows[fd.row].z <= sq.z) {
    const ri = fd.row++, row = rows[ri];
    if (row.z < prevZ - 1e-9) continue;
    let best = null, bd = Infinity;
    row.cells.forEach((c, ci) => {
      const d = sq.x < c.x0 ? c.x0 - sq.x : sq.x > c.x1 ? sq.x - c.x1 : 0;
      if (d < bd) { best = ci; bd = d; }
    });
    if (best === null) continue;
    // A drained add cell (thief) applies its live value minus the drained amount, rounded down (gate arithmetic is whole).
    const c = row.cells[best], g = fd.gates.find(x => x.row === ri && x.cell === best), dr = fd.drain[ri + ':' + best];
    const value = dr === undefined ? (g ? g.v : c.value) : Math.floor((g ? g.v : c.value) - dr + 1e-9);
    const positive = (c.op === 'add' && value > 0) || (c.op === 'mul' && value > 1);
    out.push({ op: c.op, special:c.special,row:ri,cell:best,value, z: row.z, bonus: positive ? Math.floor(sumAt(ctx, 'gate.bonus') + 1e-9) : 0 });
  }
  dropGates(ctx, g => g.row >= fd.row);
  for (const k of Object.keys(fd.drain)) if (+k.slice(0, k.indexOf(':')) < fd.row) delete fd.drain[k];
  return out;
}
/** Thief drain (BE calls it for a foe with `drain`): the nearest add cell of an uncrossed row within `reach` of (x, z)
 *  loses frac x |its base value| per second (fractional, may go below 0). Returns true when a cell was drained. */
export function drainNear(ctx, x, z, reach, frac) {
  const rows = ctx.stage.rows, fd = ctx.st.field;
  let best = null, bd = Infinity;
  for (let ri = fd.row; ri < rows.length && rows[ri].z <= z + reach; ri++) {
    if (rows[ri].z < z - reach) continue;
    rows[ri].cells.forEach((c, ci) => {
      if (c.op !== 'add') return;
      const d = Math.hypot((c.x0 + c.x1) / 2 - x, rows[ri].z - z);
      if (d <= reach && d < bd - 1e-12) { bd = d; best = ri + ':' + ci; }
    });
  }
  if (best === null) return false;
  const [ri, ci] = best.split(':').map(Number);
  fd.drain[best] = (fd.drain[best] ?? 0) + frac * Math.abs(rows[ri].cells[ci].value) * DT;
  return true;
}
/** Live value of an add/mul cell as it would apply now (projection). */
export function cellValue(ctx, ri, ci) {
  const fd = ctx.st.field, c = ctx.stage.rows[ri].cells[ci], g = fd.gates.find(x => x.row === ri && x.cell === ci), dr = fd.drain[ri + ':' + ci];
  return dr === undefined ? (g ? g.v : c.value) : Math.floor((g ? g.v : c.value) - dr + 1e-9);
}

// ---------------- props ----------------
/** R3: props enter the window as L2 hp bodies; passed props are removed (no kill credit). */
export function propWindow(ctx) {
  const list = ctx.stage.props, fd = ctx.st.field, sz = ctx.st.squad.z, w = ctx.stage.window;
  while (fd.propNext < list.length && list[fd.propNext].z <= sz + w.ahead) {
    const row = list[fd.propNext];
    if (row.group !== undefined && fd.opened.includes(row.group)) { fd.propNext++; continue; } // an opened group's dormant boxes never come
    const d = ctx.def(row.def);
    const l2 = ctx.l2.spawn({ label: 'prop', targetMeta: { definitionId: row.def, ...(d.tags ? { tags: d.tags } : {}), ...(d.tier !== undefined ? { tier: d.tier } : {}) }, team: 'enemy', defense: d.defense, vitals: 'hp', hp: row.hp ?? d.hp, maxHp: row.hp ?? d.hp, x: row.x, z: row.z,
      ...fieldShape(d.halfX, d.halfZ, d.bodyParts), attack: row.attack ?? d.attack, attackSpeed: 1, moveSpeed: 0, killable: true, displaceable: false,
      hittable: (d.hittable ?? true) && !isOpen(d, ctx.st.clock.t), guidance: 'none', abilities: d.contact ? [{ ability: d.contact.ability, auto: false }] : [], reactions: [] });
    const id = ctx.newId();
    ctx.link(l2, { role: 'hazard:' + d.label, def: row.def, kind: 'prop', id });
    // x0: sway centre; next: persistent contact clock; trig: telegraphed trigger {at, x, z} once started; group: lucky
    // box group of the stage row (null = none).
    fd.props.push({ id, def: row.def, l2, x: row.x, z: row.z, x0: row.x, bit: false, next: 0, trig: null, group: row.group ?? null, ...(row.sweep ? { sweepRow: fd.propNext, sweepAt: ctx.st.clock.t } : {}), ...(row.rewardKey === undefined ? {} : { rewardKey: row.rewardKey }) });
    fd.propNext++;
  }
}
/** Shutter cycle (bprop.cycle): open during the first `open` s of every `period` (shifted by `offset`), from the
 *  absolute clock, so it needs no state. Open = shots and the squad pass (not hittable, no contact). */
export const isOpen = (d, t) => !!d.cycle && ((t + (d.cycle.offset ?? 0)) % d.cycle.period + d.cycle.period) % d.cycle.period < d.cycle.open - 1e-9;
/** R3: prop motion (sway / roll), shutter cycles and triggers. A trigger fixes its point at the telegraph start (the prop stops) and,
 *  after `warn`, returns its event payload (BR runs it in the follow-up rounds) and the prop is removed (no kill). */
export function moveProps(ctx) {
  const fd = ctx.st.field, sq = ctx.st.squad, t = ctx.st.clock.t, payloads = [];
  for (const p of [...fd.props]) {
    const d = ctx.def(p.def), e = ctx.l2.body(p.l2);
    if (!e || !e.alive) continue;
    if (p.trig) {
      if (t + 1e-9 < p.trig.at) continue;
      fd.props = fd.props.filter(x => x !== p);
      ctx.drop(p.l2);
      const g = d.trigger;
      payloads.push({ kind: 'trigger', epoch: ctx.st.clock.epoch, x: p.trig.x, z: p.trig.z, team: g.team, ability: g.ability, attack: g.attack, role: 'hazard:' + d.label, def: p.def, creditRole: 'hazard:' + d.label });
      continue;
    }
    if (p.sweepRow !== undefined) {
      const { min, max, speed, dir } = ctx.stage.props[p.sweepRow].sweep;
      const span = max - min, start = dir === 1 ? p.x0 - min : max - p.x0 + span;
      const travelled = (start + (t - p.sweepAt) * speed) % (2 * span);
      p.x = Math.max(min, Math.min(max, min + Math.min(travelled, 2 * span - travelled)));
    } else if (d.move?.kind === 'sway') p.x = Math.max(-EDGE, Math.min(EDGE, p.x0 + d.move.amp * Math.sin(2 * Math.PI * t / d.move.period)));
    else if (d.move?.kind === 'roll') p.z -= d.move.speed * DT;
    if (d.move) ctx.l2.move(p.l2, p.x, p.z);
    if (d.cycle) { const h = (d.hittable ?? true) && !isOpen(d, t); if (e.hittable !== h) { ctx.l2.setHittable(p.l2, h); ctx.cue({ kind: 'shutter', id: p.id, open: !h }); } }
    if (d.trigger && Math.hypot(sq.x - p.x, sq.z - p.z) <= d.trigger.dist) p.trig = { at: t + d.trigger.warn, x: p.x, z: p.z };
  }
  return payloads;
}
/** R4: shared body geometry with strict contact: consumed props bite once, persistent ones (contact.every)
 *  every `every` s. Floor zones: squad centre inside the rectangle -> the zone source (moved to the squad) bites. */
export function detectContacts(ctx) {
  const sq = ctx.st.squad, body=ctx.l2.body(ctx.st.forces.body.l2), t = ctx.st.clock.t, out = [];
  for (const p of ctx.st.field.props) {
    const d = ctx.def(p.def);
    if (p.bit || !d.contact || p.trig || isOpen(d, t)) continue;
    const e=ctx.l2.body(p.l2);
    if (!e?.alive || !bodyOverlaps(body,e,false)) continue;
    if (d.contact.every === undefined) p.bit = true;
    else if (t + 1e-9 >= p.next) p.next = t + d.contact.every;
    else continue;
    out.push({ src: p.l2, ability: d.contact.ability, owner: 'prop', id: p.id });
  }
  for (const z of ctx.st.field.zones) {
    if (sq.z < z.z0 || sq.z > z.z1 || sq.x < z.x0 || sq.x > z.x1 || t + 1e-9 < z.next) continue;
    const d = ctx.def(z.def);
    z.next = t + d.every;
    ctx.l2.place(z.l2, sq.x, sq.z);
    out.push({ src: z.l2, ability: d.ability, owner: 'zone', id: z.id });
  }
  return out;
}
/** R3: floor zones enter the window as non-hittable port sources (L2 owns the damage/status of their ability). */
export function zoneWindow(ctx) {
  const list = ctx.stage.zones ?? [], fd = ctx.st.field, sz = ctx.st.squad.z, w = ctx.stage.window;
  while (fd.zoneNext < list.length && list[fd.zoneNext].z0 <= sz + w.ahead) {
    const row = list[fd.zoneNext++];
    if (row.z1 < sz - w.back) continue;
    const d = ctx.def(row.def);
    const l2 = ctx.l2.spawn({ label: 'zone', targetMeta: { definitionId: row.def }, team: 'enemy', defense: 'human', vitals: 'port', portAffinity: 'none', x: (row.x0 + row.x1) / 2, z: (row.z0 + row.z1) / 2, r: 0.1,
      attack: d.attack, attackSpeed: 1, moveSpeed: 0, killable: false, displaceable: false, hittable: false, guidance: 'none', abilities: [{ ability: d.ability, auto: false }], reactions: [] });
    const id = ctx.newId();
    ctx.link(l2, { role: 'hazard:' + d.label, def: row.def, kind: 'zone', id });
    fd.zones.push({ id, def: row.def, l2, z0: row.z0, z1: row.z1, x0: row.x0, x1: row.x1, next: 0 });
  }
}
/** After C1: a consumed prop (drum hit by the squad body) is removed (contact loss only, no explosion, no kill).
 *  Passed props, zones and gate rows leave the window. */
export function consumeAndCull(ctx) {
  const fd = ctx.st.field, sz = ctx.st.squad.z, back = ctx.stage.window.back;
  for (const p of [...fd.props]) if (p.bit || p.z < sz - back) { fd.props = fd.props.filter(x => x !== p); ctx.drop(p.l2); }
  for (const z of [...fd.zones]) if (z.z1 < sz - back) { fd.zones = fd.zones.filter(x => x !== z); ctx.drop(z.l2); }
  dropGates(ctx, g => ctx.stage.rows[g.row].z >= sz - back);
}
/** Segment change: every BF body leaves (the new StageSpec restarts the cursors). */
export function clearSegment(ctx) {
  const fd = ctx.st.field;
  for (const x of [...fd.props, ...fd.gates, ...fd.zones]) ctx.drop(x.l2);
  fd.props = []; fd.gates = []; fd.zones = [];
}
/** L2 kill of a prop (ev: the L2 kill event with the death point, E05-B P2-1): capture the immutable payload now (no L2
 *  id inside); creditRole = the destroyer's role. reward: troops / special for BR to grant. */
export function onKill(ctx, ev, killerRole) {
  const fd = ctx.st.field, p = fd.props.find(x => x.l2 === ev.tgt);
  if (!p) return null;
  fd.props = fd.props.filter(x => x !== p);
  const d = ctx.def(p.def);
  // Lucky boxes: opening one box of a group closes the others: they stop being hittable now and leave at the next
  // consume barrier (no reward, no kill; L2 bodies are never dropped while this tick's events are read); dormant
  // members never spawn. A second box of an opened group killed in the same tick gives nothing.
  let reward = d.reward?.kind === 'external' && p.rewardKey !== undefined ? { ...d.reward, key: p.rewardKey } : d.reward ?? null;
  if (p.group !== null && reward) {
    if (fd.opened.includes(p.group)) reward = null;
    else {
      fd.opened.push(p.group);
      const gone = fd.props.filter(x => x.group === p.group);
      for (const x of gone) { x.bit = true; const e = ctx.l2.body(x.l2); if (e && e.alive) ctx.l2.setHittable(x.l2, false); }
      ctx.cue({ kind: 'groupOpened', group: p.group, removed: gone.length });
    }
  }
  const base = { epoch: ctx.st.clock.epoch, x: ev.x, z: ev.z, role: 'hazard:' + d.label, def: p.def, creditRole: killerRole };
  const payloads = d.death ? [
    { ...base, kind: d.death.kind, team: 'ally', ability: d.death.ability, attack: d.death.attack },
    ...(d.death.extra ?? []).map(e => ({ ...base, kind: d.death.kind, ...e }))
  ] : [];
  return { kind: 'prop', reward, payloads };
}

// ---------------- fieldAction (kit) ----------------
/** gatePull: the nearest live gate row ahead (z > squad z + 1) with a cell below its cap has those cells set to the cap.
 *  pathGuard: untriggered hazards (trigger or contact props) within `dist` ahead are removed without effect.
 *  check = true: only answers the refusal reason (null = would apply); the cast pre-check uses it (atomic cast). */
export function fieldAction(ctx, a, check) {
  const fd = ctx.st.field, sq = ctx.st.squad;
  if (a.field === 'gatePull') {
    const rows = ctx.stage.rows, cand = fd.gates.filter(g => rows[g.row].z > sq.z + 1 && g.v !== rows[g.row].cells[g.cell].shot.cap);
    if (!cand.length) return 'no-gate';
    const ri = Math.min(...cand.map(g => g.row));
    if (check) return null;
    for (const g of cand) if (g.row === ri) { const before=g.v; g.v = rows[ri].cells[g.cell].shot.cap; g.acc = 0; countGateFlip(ctx,g,before); }
    ctx.cue({ kind: 'fieldAction', field: a.field, row: ri });
    return null;
  }
  const dist = a.dist ?? 12;
  const hit = fd.props.filter(p => { const d = ctx.def(p.def); return (d.trigger || d.contact) && p.z >= sq.z && p.z - sq.z <= dist; });
  if (!hit.length) return 'no-hazard';
  if (check) return null;
  for (const p of hit) ctx.drop(p.l2);
  fd.props = fd.props.filter(p => !hit.includes(p));
  ctx.cue({ kind: 'fieldAction', field: a.field, removed: hit.length });
  return null;
}
