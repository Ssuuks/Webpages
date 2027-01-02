// CD-E04/E05-B BE — enemy spawn window, typed movement intent (walk / charge / leap / burrow), evade, contact detection,
// death behaviour (payload / children at the L2 kill point), boss phases (S2 -> S8 -> S1), pattern selection/schedule/
// cooldown/enrage and telegraphs (CD-E03 §6.2, §6.10, §6.13, §6.14.4, §7.4). Owns `state.foes` only. HP, damage and
// statuses are L2's: BE reads entity queries each tick and keeps no copy. No content-ID branches: behaviour comes from
// typed data (bfoeMove / bdeath / boss patterns); labels are opaque role tails.
import { DT } from '../kernel/contracts.js';
import { keyedRng, rand } from '../kernel/rng.js';
import { hitHalf, SQUAD_DEPTH, touches, EDGE, radiusWithCap } from './geometry.js';
import { rowCircles } from './l2/geometry.js';
import { aimStrike } from './strike-aim.js';
import { MAX_MAGNITUDE } from './l2/engine.js';
import { admitSwap, finiteProduct, SQUAD_R_CAP } from './content.js';
import { chapterFight, sweepX, bossTempo, bossInterval, rhythmStart, rhythmTick, rhythmHits, nextWallRow, ventCounter, rematchFor, actUpdate, advanceOnly, advanceTick, closeMissed, phaseAdvance, brawlTick, BRAWL_GAP, comboUpdate, createDuel, exposedNow, holdsStill, inBrawl, laneStrike, mixOnly, noteMix, noteStop, quickDue, openRest, recoilPayload, sceneSpawns, sized, splitDamage, startCombo, startPounce, styleMove, troopScale } from './boss-duel.js';

/** 적과 보스가 없는 처음 상태를 만든다. */
export function createFoes() { return { next: 0, active: [], boss: null }; }
const shapeOfBody = (hx, hz, k) => { const c = rowCircles(hx, hz, k); return c.length === 1 ? { r: c[0].r } : { circles: c }; };
const clampX = x => Math.max(-EDGE, Math.min(EDGE, x));
/** Composed foe.move modifier (multiplies; one reader: BE R4). */
const moveMul = ctx => finiteProduct(ctx.at('foe.move').map(c => c.v), 10);

/** One foe body (window rows, death children and boss summons share it). Returns the record. */
export function spawnFoe(ctx, defId, x, z, instance = {}, origin = 'stage') {
  const d = ctx.def(defId);
  const l2 = ctx.l2.spawn({ label: d.targetLabel ?? 'foe', targetMeta: { definitionId: defId, ...(d.tags ? { tags: d.tags } : {}), ...(d.tier !== undefined ? { tier: d.tier } : {}) }, team: 'enemy', defense: d.defense, vitals: 'hp', hp: (instance.hp ?? d.hp) * (ctx.encounterHpScale ?? 1), maxHp: (instance.hp ?? d.hp) * (ctx.encounterHpScale ?? 1), x, z, r: d.r,
    attack: instance.attack ?? d.attack, attackSpeed: 1, moveSpeed: (instance.speed ?? d.speed) * (d.moveScale ?? 1), killable: true, displaceable: d.pushable !== false, hittable: true, guidance: 'full',
    abilities: [{ ability: d.contact.ability, auto: false }, ...(d.move?.ability !== undefined ? [{ ability: d.move.ability, auto: false }] : []),
      ...(d.abilities ?? []).map(ability => ({ ability, auto: true }))], reactions: [] });
  const id = ctx.newId();
  ctx.link(l2, { role: 'foe:' + d.label, def: defId, kind: 'foe', id });
  // mv: the movement act in progress (charge/leap/burrow); used: the one-shot act already started; ev: next evade time.
  const rec = { id, def: defId, l2, origin, bit: false, mv: null, used: false, ev: d.evade ? ctx.st.clock.t + d.evade.every : null, ...(instance.recoil ? { recoil: instance.recoil } : {}), ...(origin==='summon'&&instance.independentWave===true?{independentWave:true}:{}), ...(d.grow ? { grow: { z, attack: instance.attack ?? d.attack } } : {}) };
  if (d.death?.some(x => x.hpShare)) rec.kin = instance.hp ?? d.hp;
  ctx.st.foes.active.push(rec);
  return rec;
}
/** R4: dormant -> active when inside [squad.z - back, squad.z + ahead] and (optional row `at`) the segment time came. */
export function spawnWindow(ctx) {
  const list = ctx.stage.foes, fs = ctx.st.foes, sz = ctx.st.squad.z, w = ctx.stage.window, t0 = ctx.st.field.t0;
  while (fs.next < list.length && list[fs.next].z <= sz + w.ahead) {
    const row = list[fs.next];
    if (row.at !== undefined && ctx.st.clock.t + 1e-9 < t0 + row.at) break; // a wave waits for its time (rows stay ordered)
    fs.next++;
    if (row.z < sz - w.back) {
      ctx.traceFoe?.('passedBeforeSpawn', {origin:'stage',def:row.def});
      continue;
    }
    spawnFoe(ctx, row.def, row.x, row.z, row);
  }
}
/** Children of a death `spawn` payload or a boss summon (event path, counted in the event budget by BR). */
/** A summon line (boss `line`) has `rows` rows `dz` apart, each with its own `skip` slots left empty (the gaps). */
export function spawnChildren(ctx, p) {
  let n = 0;
  for (let r = 0; r < (p.rows ?? 1); r++) for (let i = 0; i < p.count; i++) {
    if (p.skip?.[r]?.includes(i)) continue;
    spawnFoe(ctx, p.foe, clampX(p.x + (p.count === 1 ? 0 : p.spread * (2 * i / (p.count - 1) - 1))), p.z - r * (p.dz ?? 0), p.body ?? {}, p.def?.startsWith('bboss:') ? 'summon' : 'split');
    n++;
  }
  return n;
}
/** Where a marching foe (bfoe.beat) is on the shared clock: strides finished (a fraction while it walks) and whether it halts now. */
export function beatAt(beat, t) {
  const n = t / (beat.go + beat.rest), whole = Math.floor(n + 1e-9), at = Math.max(0, t - whole * (beat.go + beat.rest)), halt = at + 1e-9 >= beat.go;
  return { stride: whole + (halt ? 1 : at / beat.go), halt };
}
/** Restore check of the per-body records the walk and the kill read later (bfoe.grow, a boss pattern's recoil). */
export function verifyFoeExtras(need, ctx, f, e, d) {
  const at = 'foes.active', only = (o, keys) => !!o && typeof o === 'object' && Object.keys(o).sort().join(',') === keys, w = ctx.stage.window;
  if (!d.grow) need(f.grow === undefined, at + '.grow', 'only a growing body rolls');
  else {
    need(only(f.grow, 'attack,z') && Number.isFinite(f.grow.z) && Number.isFinite(f.grow.attack), at + '.grow', 'roll record');
    need(f.grow.attack > 0 && f.grow.attack * d.grow.attack <= MAX_MAGNITUDE, at + '.grow.attack', 'roll attack range');
    need(Math.abs(f.grow.z - e.z) <= w.ahead + w.back, at + '.grow.z', 'roll start near the body');
    need(e.r >= d.r - 1e-9 && e.r <= d.grow.r + 1e-9, at + '.grow', 'size between start and full');
  }
  need(f.kin === undefined ? !d.death?.some(x => x.hpShare) : Number.isFinite(f.kin) && f.kin > 0 && f.kin <= MAX_MAGNITUDE, at + '.kin', 'HP its children share');
  need(f.past === undefined || f.past === true && ctx.cfg.mode.breach !== undefined, at + '.past', 'crossed a defence line');
  if(f.independentWave!==undefined){
    const b=ctx.st.foes.boss;
    need(f.independentWave===true&&f.origin==='summon'&&!!b&&ctx.def(b.def).patterns.some(p=>p.scene==='roll'&&p.foe===f.def&&rematchFor(ctx.cfg.mode,p)?.secondLead),'foes.active.independentWave','independent rematch roll only');
  }
  if (f.recoil === undefined) return;
  const boss = ctx.st.foes.boss, p = boss && only(f.recoil, 'damage,pat,within') ? ctx.def(boss.def).patterns[f.recoil.pat] : null;
  need(!!p?.recoil && p.foe === f.def && f.recoil.within === p.recoil.within && Number.isFinite(f.recoil.damage) && f.recoil.damage > 0 && f.recoil.damage <= MAX_MAGNITUDE, at + '.recoil', 'recoil of a boss pattern');
}
/** Thieves (bfoe.drain): active foes that drain a nearby gate cell this tick (BF applies it: BR R4 after movement). */
export function drainers(ctx) {
  const out = [];
  for (const f of ctx.st.foes.active) {
    const d = ctx.def(f.def);
    if(!d.drain)continue;
    const e = ctx.l2.body(f.l2);
    if (e && e.alive) out.push({ x: e.x, z: e.z, reach: d.drain.reach, frac: d.drain.frac });
  }
  return out;
}

/** Bound ordinary lateral pursuit without adding a second position/velocity owner (CD-BAL AI P0/P1).
 *  Data (bfoe.steer): speed (lateral cap m/s), distance (activation), react (s — aims at the squad's position `react`
 *  seconds ago, back-extrapolated from its current vx, so a feint then a reversal still works), flank (m — approach from
 *  the foe's own side while farther than flank.until, then converge), escort (follow the nearest non-escort foe ahead
 *  within reach, holding `gap` m behind it), spread (m — light separation from neighbours read from the tick snapshot).
 *  Check the segment at each divider, so steering cannot cut through a closed lane. Deterministic: no RNG, no new state. */
function steerTarget(ctx, e, p, ahead, mates, selfId) {
  const sq = ctx.st.squad;
  let tx = sq.x - (p.react ? (sq.vx ?? 0) * p.react : 0);
  if (p.flank && ahead > p.flank.until) tx += (e.x >= sq.x ? 1 : -1) * p.flank.dx;
  if (p.escort) {
    const lead = mates?.find(m => !m.escort && m.z < e.z && e.z - m.z <= p.escort.reach && Math.abs(m.x - e.x) <= p.escort.reach);
    if (lead) tx = lead.x;
  }
  if (p.spread && mates) {
    for (const m of mates) {
      if (m.id === selfId || Math.abs(m.z - e.z) > p.spread) continue;
      const dx = e.x - m.x, gap = p.spread - Math.abs(dx);
      if (gap > 0) tx += (dx === 0 ? (m.id < selfId ? 1 : -1) : Math.sign(dx)) * gap * 0.5;
    }
  }
  return tx;
}
function steerX(ctx, e, d, z, mul, mates, selfId) {
  const p = d.steer, sq = ctx.st.squad;
  const ahead = e.z - sq.z;
  if (!p || d.speed <= 0 || ahead <= 0 || Math.hypot(sq.x - e.x, ahead) > p.distance) return e.x;
  const dx = steerTarget(ctx, e, p, ahead, mates, selfId) - e.x;
  // Same effective-speed factor as forward motion; never faster than the configured steering cap at base speed.
  // Proportional near the target, bounded for large displacements; no overshoot or RNG.
  const cap = p.speed * (e.moveSpeed / d.speed) * mul;
  const step = Math.sign(dx) * Math.min(Math.abs(dx), Math.min(cap, Math.abs(dx) * 2) * DT);
  let x = clampX(e.x + step);
  for (const wall of ctx.stage?.walls ?? []) {
    if ((e.x < wall.x && x >= wall.x) || (e.x > wall.x && x <= wall.x)) {
      const at = (wall.x - e.x) / (x - e.x);
      const crossingZ = e.z + (z - e.z) * at;
      if (crossingZ >= wall.z0 && crossingZ <= wall.z1)
        x = e.x < wall.x ? Math.max(e.x, wall.x - 0.01) : Math.min(e.x, wall.x + 0.01);
    }
  }
  return x;
}
/** Forward multiplier for an ordinary walk: rush (close-range burst) and escort hold (stay `gap` behind the lead). */
function walkRate(ctx, e, d, dist, mates) {
  const p = d.steer;
  if (!p || e.z <= ctx.st.squad.z) return 1;
  if (p.rush && dist <= p.rush.within) return p.rush.mul;
  if (p.escort) {
    const lead = mates?.find(m => !m.escort && m.z < e.z && e.z - m.z <= p.escort.reach && Math.abs(m.x - e.x) <= p.escort.reach);
    if (lead && e.z - lead.z <= p.escort.gap) return 0;
  }
  return 1;
}

/** Road (m) before a gate that stays free of warnings, for picking a cell. */
const GATE_ROOM = 8;
/** At a barricade (m): how far off its line the first rank stands, how deep the crowd behind it queues, and the room of one body in it. */
const WALL_GAP = 0.3, WALL_QUEUE = 7, WALL_RANK = 0.9;
/** R4 movement intent. walk: -z at the L2 effective move speed (stunned/rooted read 0), holding at stopAt.
 *  Optional bounded lateral pursuit is data-driven, only while ordinarily walking ahead of the squad.
 *  charge: at `trigger` distance the direction is fixed (telegraph) for `warn`, then a dash of `length` along it.
 *  leap: the landing point (forward travel only, no lateral tracking) is fixed at the telegraph start; after `warn` the foe lands there (place)
 *  and fires its self ability; a foe that cannot move when the warn ends loses the leap.
 *  burrow: S8 'building' while underground (still hittable), the original class back on emerge (+ optional ability).
 *  evade: every `every` s a sidestep of dx to a side drawn from the ai stream. windAt(z): lateral push (BF data). */
export function moveFoes(ctx, windAt = () => 0, pursuit = true, forwardSpeed = 0, walls = [], tear = () => {}) {
  const t = ctx.st.clock.t, sq = ctx.st.squad, mul = moveMul(ctx), out = [];
  // mode.gateClear: a leap or a burrow is not aimed while the squad would still be told to step aside at the next gate, where it picks a cell.
  const gate = ctx.cfg?.mode.gateClear ? ctx.stage.rows[ctx.st.field.row] : undefined, choosing = gate && gate.z > sq.z ? gate.z - GATE_ROOM : Infinity;
  // pursuit: false/true or the mode's lateral scale (config.mode.pursuit); 0 keeps every foe on its authored lane.
  const scale = pursuit === true ? 1 : pursuit === false ? 0 : pursuit;
  // One position snapshot per tick for escort/spread reads, so the order of the active list never changes a result.
  let mates = null;
  const snapshot = () => mates ??= ctx.st.foes.active.flatMap(o => {
    const b = ctx.l2.body(o.l2, true);
    return b && b.alive ? [{ id: o.id, x: b.x, z: b.z, escort: !!ctx.def(o.def).steer?.escort }] : [];
  });
  for (const f of ctx.st.foes.active) {
    const e = ctx.l2.body(f.l2,true);
    if (!e || !e.alive) continue;
    const d = ctx.def(f.def), mv = d.move, canMove = e.moveSpeed > 0 && e.canMove !== false;
    let x = e.x, z = e.z;
    if (f.mv) {
      const m = f.mv;
      if (m.k === 'charge') {
        if (m.ph === 'warn') {
          if (!canMove) { f.mv = null; out.push({ kind: 'foeAct', act: 'charge', ok: false, reason: 'restricted' }); continue; }
          if (t + 1e-9 >= m.at) m.ph = 'go';
        }
        if (m.ph === 'go' && canMove) {
          const step = Math.min(m.left, mv.speed * mul * DT);
          x += m.dx * step; z += m.dz * step; m.left -= step;
          if (m.left <= 1e-9) f.mv = null;
        }
      } else if (m.k === 'leap') {
        if (t + 1e-9 < m.at) continue;
        f.mv = null;
        if (!canMove) { out.push({ kind: 'foeAct', act: 'leap', ok: false, reason: 'restricted' }); continue; }
        ctx.l2.place(f.l2, clampX(m.x), m.z);
        if (mv.ability) { const r = ctx.l2.activate(f.l2, mv.ability); out.push({ kind: 'foeAct', act: 'leap', ok: r.ok, reason: r.reason, landing: true, id: f.id, tgt: f.l2, x: clampX(m.x), z: m.z }); }
        continue;
      } else if (m.k === 'burrow') {
        if (t + 1e-9 >= m.at) {
          f.mv = null;
          ctx.l2.setDefense(f.l2, d.defense);
          if (mv.ability) { const r = ctx.l2.activate(f.l2, mv.ability); out.push({ kind: 'foeAct', act: 'emerge', ok: r.ok, reason: r.reason }); }
        } else if (Number.isFinite(m.z)) {
          z += (m.z-z)*Math.min(1,DT/(m.at-t));
          ctx.l2.move(f.l2,m.x,z);
          continue;
        } else if (canMove) z -= e.moveSpeed * mul * DT;
      }
      x = clampX(x + windAt(z) * DT);
      if (x !== e.x || z !== e.z) ctx.l2.move(f.l2, x, z);
      continue;
    }
    if (d.beat && beatAt(d.beat, t).halt) continue;
    const dist = Math.hypot(sq.x - e.x, sq.z - e.z);
    if (mv && mv.kind !== 'walk' && !f.used && dist <= mv.trigger && canMove && !(mv.kind !== 'charge' && sq.z + forwardSpeed * (mv.warn ?? mv.time) > choosing)) {
      f.used = true;
      if (mv.kind === 'charge') { const l = dist || 1; f.mv = { k: 'charge', ph: 'warn', at: t + mv.warn, x: e.x, z: e.z, dx: (sq.x - e.x) / l, dz: (sq.z - e.z) / l, left: mv.length }; }
      else if (mv.kind === 'leap') f.mv = { k: 'leap', at: t + mv.warn, x: sq.x, z: sq.z + forwardSpeed * mv.warn };
      else {
        // A moving squad crosses the original trigger point during the warning.
        // Commit to the digger's lane. No lateral retargeting once it goes under.
        const landing = forwardSpeed>0 ? {x:e.x,z:sq.z+forwardSpeed*mv.time} : {};
        f.mv = { k:'burrow', at:t+mv.time, ...landing };
        ctx.l2.setDefense(f.l2, 'building');
      }
      out.push({ kind: 'foeAct', act: mv.kind, ok: true });
      continue;
    }
    if (canMove && !(mv?.kind === 'walk' && mv.stopAt !== undefined && dist <= mv.stopAt)) {
      // Boss summon lines keep their authored formation (the gaps are the dodge), so only stage and split foes pursue.
      const chase = scale > 0 && f.origin !== 'summon';
      const social = chase && d.steer && (d.steer.escort || d.steer.spread) ? snapshot() : null;
      z -= e.moveSpeed * mul * DT * (chase ? walkRate(ctx, e, d, dist, social) : 1);
      if (d.seek && !chase) x += Math.sign(sq.x - x) * Math.min(Math.abs(sq.x - x), d.seek * e.moveSpeed / (d.speed * (d.moveScale ?? 1)) * DT);
      if (chase) x = steerX(ctx, e, d, z, mul * scale, social, f.id);
      if (walls.length && f.origin !== 'summon') {
        // The nearest barricade it has not passed: the first rank tears at it, the others wait behind. Leaps and burrows go over and under.
        const wall = walls.reduce((a, w) => e.z >= w.z + e.r - 1e-6 && (!a || w.z > a.z) ? w : a, null);
        if (wall) {
          const stop = wall.z + e.r + WALL_GAP;
          if (z <= stop) { z = Math.min(e.z, stop); tear(wall, d.attack, x); }
          else if (e.z <= stop + WALL_QUEUE && snapshot().some(m => m.id !== f.id && m.z < e.z && e.z - m.z < WALL_RANK && Math.abs(m.x - x) < WALL_RANK * .7)) z = e.z;
        }
      }
    }
    if (d.evade && t + 1e-9 >= f.ev) { f.ev = t + d.evade.every; x += (rand(ctx.st.rng.ai) < 0.5 ? -1 : 1) * d.evade.dx; }
    x = clampX(x + windAt(z) * DT);
    if (x !== e.x || z !== e.z) ctx.l2.move(f.l2, x, z);
    if (d.grow) { // size and weight follow the distance rolled, so a held ball stops growing
      const k = Math.max(0, Math.min(1, (f.grow.z - z) / d.grow.over));
      ctx.l2.setShape(f.l2, { r: d.r + (d.grow.r - d.r) * k });
      ctx.l2.setBase(f.l2, { attack: f.grow.attack * (1 + (d.grow.attack - 1) * k) });
    }
  }
  return out;
}
/** R4: body contact with the squad's legacy rectangle (±hitHalf(R), ±0.55R) vs the foe footprint; one bite each. */
export function detectContacts(ctx, R) {
  const sq = ctx.st.squad, hx = hitHalf(R), hz = SQUAD_DEPTH * R, out = [];
  for (const f of ctx.st.foes.active) {
    if (f.bit || f.mv?.k==='burrow') continue;
    const e = ctx.l2.body(f.l2);
    if (!e || !e.alive) continue;
    if (touches(e.x - sq.x, e.z - sq.z, hx, hz, e.r, e.r)) {
      f.bit = true;
      const d = ctx.def(f.def), role = 'foe:' + d.label;
      const payloads = (d.contact.events ?? []).map(p => ({ kind: 'event', epoch: ctx.st.clock.epoch, x: e.x, z: e.z, role, def: f.def, creditRole: role, ...p }));
      out.push({ src: f.l2, ability: d.contact.ability, owner: 'foe', id: f.id, payloads });
    }
  }
  return out;
}
/** After C1: bitten foes are consumed by domain remove (no kill credit). Passed foes leave the window. */
export function consumeAndCull(ctx) {
  const fs = ctx.st.foes, sz = ctx.st.squad.z, back = ctx.stage.window.back;
  for (const f of [...fs.active]) {
    const e = ctx.l2.body(f.l2);
    if (f.bit || (e && e.z < sz - back)) {
      ctx.traceFoe?.(f.bit ? 'contactConsumed' : 'passed', f);
      fs.active = fs.active.filter(x => x !== f);
      if (e) ctx.drop(f.l2);
    }
  }
}
/** Defence line: foes that walked `depth` m behind the squad this tick, each reported once. A foe that bit the squad is
 *  consumed on contact and never gets here, so contact loss and a breach cannot both come from one foe. Bodies a boss
 *  throws are its attack (their gaps are the dodge) and do not count. The foe walks on until the window drops it. */
export function crossLine(ctx, depth) {
  const out = [], line = ctx.st.squad.z - depth;
  for (const f of ctx.st.foes.active) {
    if (f.past || f.bit || f.origin === 'summon') continue;
    const e = ctx.l2.body(f.l2);
    if (!e || !e.alive || e.z >= line) continue;
    f.past = true;
    out.push({ def: f.def, x: e.x, z: e.z });
  }
  return out;
}
/** L2 kill of an active foe/boss (ev: the L2 kill event with its death point x/z, E05-B P2-1). Forgets the record and
 *  returns { boss, payloads } built now from the immutable death data (no L2 id inside), or null. */
export function onKill(ctx, ev, killerRole) {
  const fs = ctx.st.foes;
  if (fs.boss && fs.boss.l2 === ev.tgt) {
    const growthEligible = !fs.boss.down;
    fs.boss.down = true; fs.boss.tele = []; fs.boss.rep = null;
    if (fs.boss.duel) Object.assign(fs.boss.duel, { hop: null, adv: null, split: null, wave: null, combo: null, back: null });
    return { boss: true, origin:'boss', growthEligible, payloads: [] };
  }
  const f = fs.active.find(x => x.l2 === ev.tgt);
  if (!f) return null;
  fs.active = fs.active.filter(x => x !== f);
  const d = ctx.def(f.def), base = { epoch: ctx.st.clock.epoch, x: ev.x, z: ev.z, role: 'foe:' + d.label, def: f.def, creditRole: killerRole };
  const payloads = (d.death ?? []).map(x => x.kind === 'spawn'
    ? { kind: 'spawn', ...base, foe: x.foe, count: x.count, spread: x.spread, ...(f.kin ? { body: { hp: Math.max(ctx.def(x.foe).hp, f.kin * x.hpShare) } } : {}) }
    : { kind: 'event', ...base, team: x.team ?? 'enemy', ability: x.ability, attack: x.attack });
  const back = recoilPayload(ctx, f, ev);
  if (back) payloads.push({ ...back, creditRole: killerRole });
  return { boss: false, origin:f.origin, growthEligible: f.origin === 'stage', payloads };
}

// ---------------- boss ----------------
const p01Charge = mode => mode?.kind === 'campaign' && (mode.cycle ?? 1) === 1 && mode.level >= 1 && mode.level <= 15;
const bossPhase = (d, b) => b.phase ? d.phases[b.phase - 1] : null;
// Legacy front contact distance: squad depth plus the current boss body's front extent.
const bossReach = (ctx, d, b) => ctx.st.squad.z + SQUAD_DEPTH * radiusWithCap(ctx.st.squad.n, SQUAD_R_CAP) + (bossPhase(d, b)?.depth ?? d.depth) * 0.6;
const atClash = (ctx, d, b, e) => d.clash !== undefined && e.z <= bossReach(ctx, d, b) + 1e-9;
// Strength belongs to a specific, telegraphed attack. Summons, contact and
// other abilities keep their own coefficients and the ordinary stage scaling.
function bossSlot(fight, slot, attack) {
  const power = fight?.[slot.role]?.power;
  return { ability: slot.ability, auto: slot.auto, ...(power ? { attack: attack * power } : {}) };
}
/** 보스를 전장에 세우고 패턴 시계와 고유 싸움을 준비한다. */
export function enterArena(ctx, def, x, z, instance = {}) {
  const d = ctx.def(def);
  // The road of a level is always the same; its boss in chapter 2 is not. Each sortie draws its own lanes, decoys and routes.
  // Chapter 1 keeps one fight per level: its tables were fitted to that fight.
  if (ctx.cfg.mode?.kind === 'campaign' && ctx.cfg.mode.cycle === 2) ctx.st.rng.ai = { rs: keyedRng(ctx.cfg.seed, 'battle:boss', ctx.cfg.runId).rs };
  const hp = (instance.hp ?? d.hp) * (ctx.encounterHpScale ?? 1) * (d.hpMul ?? 1);
  const fight = chapterFight(ctx.cfg.mode, def);
  const attack = (instance.attack ?? d.attack) * (d.style ? troopScale(ctx.st.squad.n) : 1);
  const l2 = ctx.l2.spawn({ label: 'boss', targetMeta: { definitionId: def, ...(d.tags ? { tags: d.tags } : {}), ...(d.tier !== undefined ? { tier: d.tier } : {}) }, team: 'enemy', defense: d.defense, vitals: 'hp', hp, maxHp: hp, x, z, ...shapeOfBody(d.halfX, d.depth, 4),
    attack, attackSpeed: 1, moveSpeed: instance.speed ?? d.move?.approach ?? 0, killable: false, displaceable: false, hittable: true, guidance: 'full',
    abilities: d.slots.map(s => bossSlot(fight, s, attack)), reactions: [] });
  const id = ctx.newId();
  ctx.link(l2, { role: 'boss:' + d.label, def, kind: 'boss', id });
  // pats: next start time per pattern; gapT: earliest next start (d.gap); rep: a repeating pattern's remaining starts.
  // acc: damage taken toward the next stagger; stun: the stagger ends at this time (patterns and movement wait).
  ctx.st.foes.boss = { id, def, l2, phase: 0, slots: Object.fromEntries(d.slots.map(s => [s.role, s.ability])), pats: d.patterns.map(p =>
      ctx.st.clock.t + bossInterval(ctx, d, p, fight?.[p.role]?.first ?? (p01Charge(ctx.cfg.mode) && def === 'bboss:mid-lost-giant' && p.kind === 'charge' ? 3.5 : p.first ?? p.every), 'first')),
    ...rhythmStart(ctx,d,ctx.st.clock.t,def),
    tele: [], down: false, gapT: ctx.st.clock.t, rep: null, acc: 0, stun: 0,
    ...(d.style ? { duel: createDuel(ctx, instance.speed ?? d.move?.approach ?? 0, d.style, instance.bodies) } : {}),
    ...(d.move?.sweep?{sweep:{dir:1,next:ctx.st.clock.t,zones:[]}}:{}) };
}
/** Stagger (bboss.stagger, legacy clash knockback): damage taken outside a stagger accumulates; at `damage` the boss is
 *  staggered for `time` s (pending telegraphs and a repeat are cancelled, no carry), pushed `push` m away from the
 *  squad. Contact-only bosses also expose a separate buildup window during a charge warning. Called by BR for every L2 damage event on the boss (C2/C3 order). */
const chargePending = b => b.tele.some(x => x.kind === 'charge');
// Charge has a 1.8 s opportunity, unlike open-ended clash damage. Keep separate thresholds.
// P01: the old sublinear threshold was met by ordinary rifle fire in a fraction of a second.
// Require sustained fire against the fixed stage reference; outside P01 retain the established balance.
export const chargeInterruptNeed = (d,star3Troops,hpScale=1,mode) => d.stagger?.contactOnly
  ? Math.ceil(Math.max(d.stagger.damage * Math.max(.35, .45 * Math.sqrt((star3Troops ?? 0) / 100)),
    p01Charge(mode) ? (star3Troops ?? 0) * (d.tier === 4 ? 4.5 : 1.5) : 0)) * hpScale : null;
/** 보스를 비틀거리게 하는 데 필요한 누적 피해(돌진을 막을 때는 따로 정한 값). */
export const bossStaggerNeed = (d,star3Troops,hpScale,charge,mode) =>
  (charge && chargeInterruptNeed(d,star3Troops,hpScale,mode)) || d.stagger.damage * hpScale;
/** 보스가 받은 피해를 쌓아 비틀거림 · 돌진 저지를 처리한다. */
export function onBossDamage(ctx, amount) {
  const b = ctx.st.foes.boss;
  if (!b || b.down) return;
  // L2 can retire a lethally hit body before BR drains the batched damage
  // and kill events. Damage still counts in BR's ledger; no stagger on a dead boss.
  const e = ctx.l2.body(b.l2);
  if (!e || !e.alive) return;
  const d = ctx.def(b.def), t = ctx.st.clock.t;
  if (b.rhythm?.at !== undefined || splitDamage(ctx, b, amount)) return;
  if (!d.stagger || t + 1e-9 < b.stun) return;
  const brawl = !!b.duel && inBrawl(d, b, e, bossReach(ctx, d, b), 0.6) && b.duel.swingAt !== null;
  if (d.stagger.contactOnly && !chargePending(b) && !(b.duel ? brawl : atClash(ctx, d, b, e))) { b.acc = 0; return; }
  b.acc += amount;
  const need = brawl && !chargePending(b) ? b.duel.need : bossStaggerNeed(d,ctx.stage?.star3Troops,ctx.encounterHpScale ?? 1,chargePending(b),ctx.cfg?.mode);
  if (b.acc + 1e-9 < need) return;
  b.acc = 0; b.stun = t + d.stagger.time;
  const cancelled = b.tele.length, charge = chargePending(b); b.tele = []; b.rep = null;
  // Breaking a warned charge of a duel opens the same exposed window as surviving it.
  if (b.duel) { const c = b.duel.combo, p = d.patterns[c ? c.pat : d.patterns.findIndex(x => x.kind === 'charge')]; b.duel.combo = null; b.duel.swingAt = null; if (charge) openRest(ctx, b, p?.rest, 'broken'); }
  if (d.stagger.push) ctx.l2.move(b.l2, e.x, e.z + Math.sign(e.z - ctx.st.squad.z || 1) * d.stagger.push);
  ctx.cue({ kind: 'bossStagger', until: b.stun, cancelled, ...(charge ? {charge:true} : {}) });
}
/** Pattern interval divisor: the current phase's enrage rate x the boss.rate modifiers (multiply). */
export function bossRate(ctx, b) {
  const d = ctx.def(b.def), ph = b.phase > 0 ? d.phases[b.phase - 1] : null;
  return finiteProduct([ph?.rate ?? 1, ...ctx.at('boss.rate').map(c => c.v)], 100);
}
/** A telegraph is a promise (§6.10): it starts only when its ability will be ready at the judge time (slot cooldown and
 *  the pending telegraphs of the same ability at the current attack speed), so it never resolves as a cooldown refusal.
 *  Not startable now = the pattern stays due and retries next tick. Summons activate nothing. */
function canStart(ctx, b, e, i) {
  const p = ctx.def(b.def).patterns[i], ab = b.slots[p.role];
  if (ab === undefined) return false;
  if ((p.kind ?? 'strike') === 'summon') return true;
  const a = ctx.content.l2.require('l2ability', ab).data, slot = ctx.l2.slots(b.l2).find(s => s.ability === ab);
  const per = Math.max(a.period.value / Math.max(e.attackSpeed, 1e-9), DT);
  let ready = slot ? slot.next : Infinity;
  for (const x of b.tele) if (x.ability === ab) ready = Math.max(ready, x.at + per);
  return ready <= ctx.st.clock.t + p.warn + 1e-9 && !!aimOf(ctx, b, e, i);
}
/** Aim of a strike or charge that starts now: the squad's spot, or the nearest one that leaves a way out on the road,
 *  given this boss's other warnings and what it left burning or about to land. */
function aimOf(ctx, b, e, i) {
  const p = ctx.def(b.def).patterns[i], t = ctx.st.clock.t, ability = id => ctx.content.l2.require('l2ability', id).data, a = ability(b.slots[p.role]);
  const warned = b.tele.filter(x => x.kind !== 'summon' && x.kind !== 'light').map(x => ({ shape: ability(x.ability).shape, t: x, left: x.judgeAt - t, stays: (ability(x.ability).delivery.pulses ?? 1) > 1 }));
  const ground = (ctx.l2.fixedCircleAreas?.(new Set(Object.values(b.slots))) ?? []).map(x => ({ shape: { kind: 'circle', radius: { value: x.radius } }, t: x, left: x.from - t, stays: x.until > x.from }));
  return aimStrike({ shape: a.shape, from: e, squad: ctx.st.squad, left: p.warn + (a.delivery.kind === 'area' ? a.delivery.delay.value : 0), pending: [...warned, ...ground].filter(x => ['line', 'circle'].includes(x.shape.kind)) });
}
/** Telegraph start: point = squad position now (moved aside only as far as needed to leave a way out, strike-aim.js), origin = boss position now (the boss holds still while any telegraph is
 *  pending, so a line/cone judged from the source position matches the drawn origin). */
function startTele(ctx, b, e, i) {
  if (!canStart(ctx, b, e, i)) return false;
  const d = ctx.def(b.def), p = d.patterns[i], ab = b.slots[p.role];
  const sq = ctx.st.squad, t = ctx.st.clock.t, kind = p.kind ?? 'strike';
  const a = ctx.content.l2.require('l2ability', ab).data;
  const aim = kind === 'summon' ? sq : aimOf(ctx, b, e, i), dx = aim.x - e.x, dz = aim.z - e.z, l = Math.hypot(dx, dz) || 1;
  const delay = kind !== 'summon' && a.delivery.kind === 'area' ? a.delivery.delay.value : 0;
  if (kind === 'charge' && d.stagger?.contactOnly) b.acc = 0;
  b.tele.push({ pat: i, role: p.role, kind, ability: ab, x: aim.x, z: aim.z, ox: e.x, oz: e.z, dx: dx / l, dz: dz / l, at: t + p.warn, judgeAt: t + p.warn + delay, ...(p.quick !== undefined ? { quick: true } : {}) });
  return true;
}
/** R4: HP-threshold phase (one way; healing never reverts) applies S2 -> S8 -> S1 in one tick; then movement (only while
 *  no telegraph is pending), repeats and pattern starts. Without `gap` every due pattern starts (E04 behaviour); with
 *  `gap` one due pattern per start is drawn from the ai stream by weight and the next start waits `gap`. */
export const activeSweepZones=(boss,t)=>boss?.sweep?.zones?.filter(zone=>zone.until>t)??[];
/** 보스가 쓸고 지나간 자리에 부대가 있으면 걸리는 이동 속도 배수. */
export function bossGroundSpeed(ctx){
  const b=ctx.st.foes.boss,sq=ctx.st.squad;
  if(!b||b.down||!b.sweep)return 1;
  const sweep=ctx.def(b.def).move.sweep;
  return activeSweepZones(b,ctx.st.clock.t).some(z=>sq.x>=z.x0&&sq.x<=z.x1&&sq.z>=z.z0&&sq.z<=z.z1)?sweep.slow:1;
}
/** Starts that move the boss or open an act wait until no other warning is pending. */
const alone = p => p.kind === 'charge' || p.kind === 'pounce' || p.kind === 'combo' || p.close || p.size !== undefined;
/** 보스의 단계 전환 · 이동 · 예고 · 공격을 한 틱 진행한다. */
export function bossUpdate(ctx) {
  const b = ctx.st.foes.boss;
  if (!b || b.down) return;
  const e = ctx.l2.body(b.l2,true);
  if (!e || !e.alive) return;
  const d = ctx.def(b.def), t = ctx.st.clock.t;
  while (b.phase < d.phases.length && e.hp / e.maxHp < d.phases[b.phase].below) {
    const ph = d.phases[b.phase++];
    const roleOf = new Map([...Object.entries(b.slots).map(([r, a]) => [a, r]), ...ph.slots.map(s => [s.ability, s.role])]);
    const current = Object.values(b.slots);
    const installed = ctx.l2.slots(b.l2);
    const next = ph.slots.map(s => {
      const old = b.slots[s.role];
      const slot = { ability: s.ability, auto: s.auto };
      const attack = installed.find(x => x.ability === s.ability)?.attack;
      if (attack !== undefined) slot.attack = attack;
      if (old !== undefined && old !== s.ability) slot.from = old;
      return slot;
    });
    admitSwap(a => roleOf.get(a), current, next);
    ctx.l2.setAbilities(b.l2, { abilities: next, reactions: [] }); // S2
    ctx.l2.setDefense(b.l2, ph.defense); // S8
    ctx.l2.setShape(b.l2, shapeOfBody(d.halfX, ph.depth, 4)); // S1
    b.slots = Object.fromEntries(ph.slots.map(s => [s.role, s.ability]));
    // A telegraph shows the judgement shape of the ability captured at its start (§6.10): one whose ability the phase
    // removed is cancelled; the others keep their point and resolve. A repeat whose role lost its slot stops.
    const live = new Set(Object.values(b.slots)), cancelled = b.tele.filter(x => !live.has(x.ability));
    b.tele = b.tele.filter(x => live.has(x.ability));
    if (d.stagger?.contactOnly && cancelled.some(x => x.kind === 'charge')) b.acc = 0;
    if (b.rep && b.slots[d.patterns[b.rep.pat].role] === undefined) b.rep = null;
    if (b.duel?.combo && b.slots[d.patterns[b.duel.combo.pat].role] === undefined) b.duel.combo = null;
    // Patterns this phase introduces start on their own first delay, not on a clock that ran out long ago.
    if (b.duel) phaseAdvance(ctx, b, d);
    if (b.duel) d.patterns.forEach((p, i) => { if (b.slots[p.role] !== undefined && !current.includes(b.slots[p.role])) b.pats[i] = t + bossInterval(ctx,d,p,p.first ?? p.every,'phase'); });
    ctx.cue({ kind: 'bossPhase', phase: b.phase, cancelled: cancelled.length });
  }
  if (t + 1e-9 < b.stun) return; // staggered: no movement, no pattern start (due patterns start when it ends)
  if (!exposedNow(ctx,b) && rhythmTick(ctx,b,e)) return;
  let act = null;
  if (b.duel) {
    if (exposedNow(ctx, b)) { b.duel.calm = t; return; } // exposed: stands still, starts nothing
    act = actUpdate(ctx, b, e, d);
    if (act === 'hold') return;
    if (!act && !holdsStill(b) && !b.rep && !b.duel.combo) {
      advanceTick(ctx, b, e, d);
      if (b.duel.back !== null || styleMove(ctx, b, e, d, bossReach(ctx, d, b))) return;
    }
  } else if (d.move && !b.tele.length && !b.rep && e.canMove !== false) {
    const sq = ctx.st.squad, phase = bossPhase(d, b), rate = phase?.moveRate ?? 1;
    const mul = d.move.approach ? e.moveSpeed / d.move.approach : 1;
    const step = Math.min(Math.abs(sq.x - e.x), d.move.speed * mul * DT);
    const z = d.move.approach ? Math.max(bossReach(ctx, d, b), e.z - e.moveSpeed * rate * DT) : e.z;
    if(b.sweep){
      const sweep=d.move.sweep, path=b.sweep, halfX=sweep.halfX, halfZ=sweep.halfZ;
      const x=sweepX(path,d.move,e.x);
      if(x!==e.x && t>=path.next-1e-9){
        path.zones=activeSweepZones(b,t);
        // Project the sweep onto the playable lane even while approaching.
        path.zones.push({x0:Math.max(-EDGE,e.x-halfX),x1:Math.min(EDGE,e.x+halfX),
          z0:sq.z-halfZ,z1:sq.z+halfZ,until:t+sweep.life});
        path.next=t+.25;
      }
      if(x!==e.x||z!==e.z)ctx.l2.move(b.l2,x,z);
    }else if (step > 0 || z !== e.z) ctx.l2.move(b.l2, clampX(e.x + Math.sign(sq.x - e.x) * step), z);
  }
  const ee = ctx.l2.body(b.l2,true);
  if (b.duel && inBrawl(d, b, ee, bossReach(ctx, d, b))) {
    if (chargePending(b)) b.acc = 0;
    b.tele = b.tele.filter(x => x.quick); b.rep = null; b.duel.combo = null; // a throw in the air still lands
    const ability = b.slots[d.clash], slot = ctx.l2.slots(b.l2).find(s => s.ability === ability);
    if (brawlTick(ctx, b, ee, d) && ee.canAttack && slot && slot.next <= t + 1e-9) return { src: b.l2, ability, owner: 'boss', id: b.id };
    return;
  }
  if (b.duel) b.duel.swingAt = null;
  if (!b.duel && atClash(ctx, d, b, ee)) {
    // Like legacy clash: stop launching ranged patterns once the boss has reached the squad.
    if (d.stagger?.contactOnly && chargePending(b)) b.acc = 0;
    b.tele = []; b.rep = null;
    const ability = b.slots[d.clash], slot = ctx.l2.slots(b.l2).find(s => s.ability === ability);
    if (ee.canAttack && slot && slot.next <= t + 1e-9) return { src: b.l2, ability, owner: 'boss', id: b.id };
    return;
  }
  if (d.stagger?.contactOnly && !chargePending(b)) b.acc = 0;
  // A charge moves the boss when it resolves, so it starts alone and nothing starts while it is pending.
  if (b.duel?.combo) { comboUpdate(ctx, b, ee, d); return; }
  const charging = () => b.tele.some(x => x.kind === 'charge');
  if (b.rep && t + 1e-9 >= b.rep.next && !charging()) {
    if (startTele(ctx, b, ee, b.rep.pat) && --b.rep.left > 0) b.rep.next = t + d.patterns[b.rep.pat].repeat.gap; else b.rep = null;
  }
  const join = act === 'back' ? 'none' : b.duel ? mixOnly(ctx, b, d) ?? advanceOnly(ctx, b, d) : null; // while an act or an advance runs: only what may join it
  // What is still in the air: a throw blocks nothing but the starts that need an empty road.
  const waits = p => alone(p) && (p.close ? holdsStill(b) : b.tele.length > 0);
  const fight = chapterFight(ctx.cfg?.mode, b.def), roles = fight?.roles;
  const start = i => {
    const p = d.patterns[i], rate = bossRate(ctx, b);
    if (p.kind === 'combo') { if (!b.rep && !b.tele.length) { startCombo(ctx, b, i, rate); comboUpdate(ctx, b, ee, d); } return; }
    if (b.rep || charging() || waits(p) || !startTele(ctx, b, ee, i)) return;
    if (p.kind === 'pounce') startPounce(ctx, b, ee, p);
    if (b.duel) { if (p.quick === undefined) noteMix(ctx, b); noteStop(b); }
    b.pats[i] = t + bossInterval(ctx,d,p,(fight?.[p.role]?.every ?? p.every) / rate,'next');
    if (p.repeat) b.rep = { pat: i, left: p.repeat.count - 1, next: t + p.repeat.gap };
  };
  const due = join === 'none' ? [] : d.patterns.map((p, i) => i).filter(i => (!roles || roles.includes(d.patterns[i].role)) && d.patterns[i].quick === undefined && (join ? d.patterns[i][join] : !d.patterns[i].close) && b.slots[d.patterns[i].role] !== undefined && t + 1e-9 >= b.pats[i]);
  const left = Math.max(0, b.gapT - t), turn = due.some(i => alone(d.patterns[i])) ? left : due.length && !left ? 0 : Infinity;
  // A generic quick throw may fill real downtime, but must not steal the
  // upcoming turn of a signature attack that is already eligible in this act.
  const profile=bossTempo(ctx,d),signature=p=>profile?.signature.includes(p.role);
  const canThrow = !roles || (roles.includes('jab') && b.duel.vent);
  let quick = b.duel && canThrow ? quickDue(ctx, b, d, turn) : -1;
  if(quick>=0&&profile&&join!=='none'&&!b.rep&&!b.tele.length&&!b.duel?.wave&&!b.duel?.split){
    const warn=d.patterns[quick].warn;
    if(d.patterns.some((p,i)=>signature(p)&&!p.close&&(join?p[join]:true)&&b.slots[p.role]!==undefined&&Math.max(left,b.pats[i]-t,0)<warn&&canStart(ctx,b,ee,i)))quick=-1;
  }
  if (quick >= 0) { start(quick); return; }
  if (!due.length || charging() || b.rep) return;
  if (d.gap === undefined) { for (const i of due) start(i); return; }
  if (t + 1e-9 < b.gapT) return;
  // One start per gap: a weighted draw (ai stream) among the due patterns that can start now (charge: only alone).
  // A due combo needs an empty road: the others hold back until it is, or they would keep its turn forever.
  if (due.some(i => d.patterns[i].kind === 'combo') && b.tele.length) return;
  const ok = due.filter(i => canStart(ctx, b, ee, i) && !waits(d.patterns[i]));
  if (!ok.length) return;
  const weight=i=>(d.patterns[i].weight??1)*(signature(d.patterns[i])?profile.weight:1);
  const total = ok.reduce((sum, i) => sum + weight(i), 0);
  let r = rand(ctx.st.rng.ai) * total, pick = ok[ok.length - 1];
  for (const i of ok) { r -= weight(i); if (r < 0) { pick = i; break; } }
  start(pick);
  b.gapT = t + d.gap;
}
/** R8: resolve telegraphs due this tick while the caster is alive. strike: the slot ability at the fixed point (shape
 *  from the fixed origin); charge: the same, then the boss moves to the line end; summon: a spawn payload at the boss
 *  front (event path). Returns { results, payloads }. */
export function resolvePatterns(ctx) {
  const b = ctx.st.foes.boss, results = [], payloads = [];
  if (!b || b.down) return { results, payloads };
  if (b.rhythm?.at !== undefined) {
    if (ctx.l2.body(b.l2)?.alive) payloads.push(...rhythmHits(ctx,b,ctx.def(b.def)));
    return {results,payloads};
  }
  if (b.duel?.wave?.row !== undefined) {
    const e = ctx.l2.body(b.l2);
    if (e?.alive) payloads.push(...nextWallRow(ctx,b,e,ctx.def(b.def)));
    if (payloads.length) results.push({ pat: b.duel.wave.pat, ok: true });
    return { results, payloads };
  }
  if (!b.tele.length) return { results, payloads };
  const due = b.tele.filter(x => x.at <= ctx.st.clock.t + 1e-9);
  b.tele = b.tele.filter(x => !due.includes(x));
  const e = ctx.l2.body(b.l2);
  if (!e || !e.alive) return { results, payloads };
  const d = ctx.def(b.def);
  if (d.stagger?.contactOnly && due.some(x => x.kind === 'charge')) b.acc = 0;
  for (const x of due) {
    const p = d.patterns[x.pat];
    if (x.kind === 'light') continue; // the safe lane is only shown
    if (x.kind === 'lane') { payloads.push(laneStrike(ctx, b, d, x)); results.push({ pat: x.pat, ok: true }); continue; }
    if (x.kind === 'summon' && p.scene) { payloads.push(...sceneSpawns(ctx, b, e, d, x)); results.push({ pat: x.pat, ok: true }); continue; }
    if (x.kind === 'summon') {
      // A summon line leaves `gaps` distinct empty slots per row, drawn from the ai stream at resolution.
      const line = p.line, count = p.count ?? 1, skip = line ? Array.from({ length: line.rows ?? 1 }, () => {
        const free = Array.from({ length: count }, (_, i) => i), out = [];
        for (let g = 0; g < line.gaps; g++) out.push(free.splice(Math.floor(rand(ctx.st.rng.ai) * free.length), 1)[0]);
        return out.sort((a, c) => a - c);
      }) : null;
      payloads.push({ kind: 'spawn', epoch: ctx.st.clock.epoch, x: x.ox, z: x.oz - d.depth - 1, foe: p.foe, count, spread: p.spread ?? 1,
        ...(p.size ? { body: { hp: sized(ctx, b, e.maxHp, p.size) / (ctx.encounterHpScale ?? 1), attack: ctx.def(p.foe).attack * b.duel.k } } : {}),
        ...(line ? { rows: line.rows ?? 1, dz: line.dz ?? 1, skip } : {}), role: 'boss:' + d.label, def: b.def, creditRole: 'boss:' + d.label });
      if (b.duel && p.rest) {
        b.duel.wave = { pat: x.pat, at: ctx.st.clock.t };
        const escort = rematchFor(ctx.cfg.mode, p)?.escort;
        if (escort) {
          b.duel.wave.crackSide = 0;
          payloads.push({ kind: 'spawn', epoch: ctx.st.clock.epoch, x: ctx.st.squad.x, z: x.oz - d.depth - 1 - escort.lead,
            foe: escort.foe, count: 1, spread: 0, role: 'boss:' + d.label, def: b.def, creditRole: 'boss:' + d.label,
            body: { hp: sized(ctx, b, e.maxHp, escort) / (ctx.encounterHpScale ?? 1), attack: ctx.def(escort.foe).attack * b.duel.k } });
        }
      }
      results.push({ pat: x.pat, ok: true });
      continue;
    }
    const r = ctx.l2.activate(b.l2, x.ability, { x: x.x, z: x.z });
    results.push({ ...r, pat: x.pat });
    if (r.ok && x.quick && b.duel?.vent) {
      const counter = ventCounter(ctx, b, e, d, x);
      if (counter) payloads.push(counter);
    }
    if (x.kind === 'charge' && r.ok) {
      const len = ctx.content.l2.require('l2ability', x.ability).data.shape.length.value;
      const z = x.oz + x.dz * len;
      ctx.l2.move(b.l2, clampX(x.ox + x.dx * len), d.move?.approach ? Math.max(bossReach(ctx, d, b) + (b.duel ? BRAWL_GAP : 0), z) : z);
    }
    if (b.duel && (x.kind === 'charge' || x.kind === 'pounce' || (p.close && closeMissed(ctx, x)))) { b.duel.combo = null; b.duel.hop = null; openRest(ctx, b, p.rest, 'miss'); }
  }
  return { results, payloads };
}
