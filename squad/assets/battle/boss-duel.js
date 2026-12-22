// BE — boss duels: a boss whose definition has a `style` fights in its own way (closes in, holds, hops) and runs acts.
// Pure rules on `state.foes.boss.duel`; no content-ID branches. Every number is boss data (bboss.style / patterns).
//   wave   summon pattern with `rest`: the boss is exposed once every summoned body is dead or behind the squad.
//   wall   three moving walls, one weak; split  two decoys walk beside the real boss; throw  one body rolls from a lane.
//   pounce the boss jumps at a warned point and lies exposed; combo  an ordered list of lane warnings (kings).
// Summoned bodies are sized by the time this squad needs to break them (`secs` of its measured fire), never more than
// `share` of the boss HP: a weak squad is not walled off, a strong one tears through. Attacks follow the troops that
// entered the arena (sublinear), so a hit means the same at 30 and at 800 soldiers.
import { DT } from '../kernel/contracts.js';
import { rand } from '../kernel/rng.js';
import { EDGE } from './geometry.js';

export const LANES = Object.freeze([-10 / 3, 0, 10 / 3]);
export const TROOP_REF = 80, TROOP_EXP = 0.75, TROOP_MIN = 0.35, TROOP_MAX = 8, SLOWEST_KILL = 60;
/** The brawler stops this far in front of its contact distance so both bodies stay readable. */
export const BRAWL_GAP = 2.2;
const RETREAT = 12, SWING_WINDUP = 0.9, AFTER_REST = 0.4, NEXT_SCENE = 3.4, MIX_GAP = 2.6, MIX_FIRST = 1;
const clampX = x => Math.max(-EDGE, Math.min(EDGE, x));

export const troopScale = n => Math.min(TROOP_MAX, Math.max(TROOP_MIN, (Math.max(1, n) / TROOP_REF) ** TROOP_EXP));
/** Damage dealt so far to foes and bosses, from the run's own ledger. */
function dealt(st) {
  let sum = 0;
  for (const byDef of Object.values(st.stats.damage)) for (const [def, v] of Object.entries(byDef)) if (def.startsWith('bfoe:') || def.startsWith('bboss:')) sum += v;
  return sum;
}
export const createDuel = ctx => ({ k: troopScale(ctx.st.squad.n), stand: { x: ctx.st.squad.x, t: ctx.st.clock.t, hits: 0, at: -9 }, t0: ctx.st.clock.t, dealt0: dealt(ctx.st), rest: 0, exposed: 1, back: null, swingAt: null, need: 0,
  hop: null, nextHop: ctx.st.clock.t + 1.2, split: null, wave: null, combo: null, mixAt: 0 });
/** This squad's fire (HP per second) since the arena opened; a floor keeps a run that has not hit yet sane. */
export function firepower(ctx, b, maxHp) {
  const t = Math.max(1, ctx.st.clock.t - b.duel.t0);
  return Math.max(maxHp / SLOWEST_KILL, (dealt(ctx.st) - b.duel.dealt0) / t);
}
export const sized = (ctx, b, maxHp, { secs, share }) => Math.max(1, Math.min(share * maxHp, secs * firepower(ctx, b, maxHp)));

// ---------------- standing still ----------------
// `bboss.stand`: a squad that has not left its spot (`radius`) for `after` seconds draws the boss's aimed basics into every
// idle moment, and each further hit taken on the same spot hurts `grow` times more. Leaving the spot clears both, so one
// late dodge stays cheap while never moving always loses. A cleared wave opens no window for a standing squad either.
const STACK_GAP = 1.1; // hits closer together than this belong to one attack
export function standUpdate(ctx, b) {
  const s = b.duel.stand, sq = ctx.st.squad;
  if (Math.abs(sq.x - s.x) >= ctx.def(b.def).stand.radius) b.duel.stand = { x: sq.x, t: ctx.st.clock.t, hits: 0, at: -9 };
}
export const standing = (ctx, b, d) => !!b.duel && ctx.st.clock.t - b.duel.stand.t >= d.stand.after;
const standMul = (d, hits) => Math.min(d.stand.max, d.stand.grow ** Math.max(0, hits - 1));
/** Loss multiplier of one hit on the squad during a duel; counts the hit. */
export function standHit(ctx) {
  const b = ctx.st.foes?.boss;
  if (!b?.duel || b.down) return 1;
  const s = b.duel.stand, t = ctx.st.clock.t;
  if (t - s.at >= STACK_GAP) { s.hits++; s.at = t; }
  return standMul(ctx.def(b.def), s.hits);
}

const phaseOf = (d, b) => (b.phase ? d.phases[b.phase - 1] : null);
export const bossStyle = (d, b) => phaseOf(d, b)?.style ?? d.style ?? null;
/** Damage multiplier on an exposed boss (BA reads it as a base-attack multiplier of every allied source). */
export const bossExposed = ctx => { const b = ctx.st.foes?.boss; return b?.duel && !b.down && b.duel.rest > ctx.st.clock.t + 1e-9 ? b.duel.exposed : 1; };
export const exposedNow = (ctx, b) => !!b.duel && ctx.st.clock.t + 1e-9 < b.duel.rest;
export function openRest(ctx, b, rest, why) {
  if (!rest) return;
  const u = b.duel; u.rest = ctx.st.clock.t + rest.time; u.exposed = rest.exposed; b.gapT = Math.max(b.gapT, u.rest + AFTER_REST);
  ctx.cue({ kind: 'bossRest', until: u.rest, why });
}
const bodyZ = (ctx, f) => ctx.l2.body(f.l2)?.z ?? -Infinity;
const ahead = ctx => ctx.st.foes.active.some(f => f.origin === 'summon' && bodyZ(ctx, f) > ctx.st.squad.z - 0.5);

/** The decoys vanish; `found` = the squad kept its fire on the real one long enough. */
export function endSplit(ctx, b, found) {
  const u = b.duel, d = ctx.def(b.def), i = u.split.pat, p = d.patterns[i], fs = ctx.st.foes;
  for (const f of fs.active) if (f.def === p.foe) { ctx.traceFoe?.('contactConsumed', f); if (ctx.l2.body(f.l2)) ctx.drop(f.l2); }
  fs.active = fs.active.filter(f => f.def !== p.foe);
  b.tele = []; b.rep = null; b.pats[i] = ctx.st.clock.t + (found ? p.rest?.time ?? 0 : 0) + NEXT_SCENE; u.back = u.split.z; u.split = null;
  if (found) openRest(ctx, b, p.rest, 'found');
}
/** Boss damage while split: true = consumed here (no stagger build-up). */
export function splitDamage(ctx, b, amount) {
  const s = b.duel?.split;
  if (!s) return false;
  s.acc += amount; // the act ends on the boss's next tick: decoys may still have queued events in this one
  return true;
}
/** One tick of the running act. 'hold' = the boss does nothing else this tick; 'mix' = basics may still join. */
export function actUpdate(ctx, b, e, d) {
  const u = b.duel, t = ctx.st.clock.t, sq = ctx.st.squad, style = bossStyle(d, b);
  if (u.wave && t > u.wave.at + 0.2 && !ahead(ctx)) {
    const i = u.wave.pat, p = d.patterns[i];
    const still = u.stand.t <= u.wave.at; // a squad that never left its spot since the wave came gets no opening
    u.wave = null; b.pats[i] = t + (still ? 0 : p.rest.time) + NEXT_SCENE; if (!still) openRest(ctx, b, p.rest, 'clear');
    return 'hold';
  }
  if (u.hop) {
    const h = u.hop, r = Math.min(1, (t - h.t0) / h.air);
    ctx.l2.move(b.l2, clampX(h.x0 + (h.x1 - h.x0) * r), h.z0 + (h.z1 - h.z0) * r);
    if (r >= 1) { u.hop = null; u.nextHop = t + (style?.every ?? 1.5); }
    return 'hold';
  }
  if (u.split) {
    const found = u.split.acc >= u.split.find;
    if (found || t >= u.split.until) { endSplit(ctx, b, found); return 'hold'; }
    if (!b.tele.length && !b.rep) ctx.l2.move(b.l2, e.x, Math.max(sq.z + 7, e.z - 1.2 * DT));
    return 'mix';
  }
  if (u.back !== null && !b.tele.length) {
    const z = Math.min(Math.max(u.back, e.z), e.z + RETREAT * DT);
    ctx.l2.move(b.l2, e.x, z);
    if (z >= u.back - 1e-9) u.back = null;
    return 'hold';
  }
  return u.wave ? 'mix' : null;
}
/** Movement of a styled boss that is neither acting nor warning. Returns true when a hop started. */
export function styleMove(ctx, b, e, d, reachZ) {
  const u = b.duel, st = bossStyle(d, b), sq = ctx.st.squad, t = ctx.st.clock.t, step = st.speed * (st.kind === 'hop' ? st.every + st.air : DT); // a hop covers the ground of its whole cycle
  const goal = st.kind === 'brawl' ? reachZ + BRAWL_GAP : sq.z + st.keep;
  const z = e.z > goal ? Math.max(goal, e.z - step) : st.kind === 'brawl' ? e.z : Math.min(goal, e.z + step);
  if (st.kind === 'hop') {
    if (t < u.nextHop) return false;
    const near = LANES.reduce((a, x, i) => (Math.abs(x - e.x) < Math.abs(LANES[a] - e.x) ? i : a), 0), other = [0, 1, 2].filter(i => i !== near);
    u.hop = { t0: t, air: st.air, x0: e.x, x1: LANES[other[Math.floor(rand(ctx.st.rng.ai) * other.length)]], z0: e.z, z1: z };
    return true;
  }
  const dx = sq.x - e.x;
  ctx.l2.move(b.l2, clampX(e.x + Math.sign(dx) * Math.min(Math.abs(dx), st.side * DT)), z);
  return false;
}
export const inBrawl = (d, b, e, reachZ, slack = 0.2) => bossStyle(d, b)?.kind === 'brawl' && e.z <= reachZ + BRAWL_GAP + slack;
/** In contact: the push-back need is fixed when contact starts and fills a little by itself, so a squad cut down during
 *  the brawl still gets free. Returns true when a swing may land now. */
export function brawlTick(ctx, b, e, d) {
  const u = b.duel, t = ctx.st.clock.t, st = bossStyle(d, b);
  if (u.swingAt === null) { u.swingAt = t + SWING_WINDUP; u.need = sized(ctx, b, e.maxHp, d.stagger.brawl); }
  b.acc += u.need * 0.2 * DT;
  return t >= u.swingAt && Math.abs(e.x - ctx.st.squad.x) <= st.reach;
}

// ---------------- combos (kings) ----------------
export function startCombo(ctx, b, i, rate) {
  const p = ctx.def(b.def).patterns[i], t = ctx.st.clock.t, v = Math.floor(rand(ctx.st.rng.ai) * p.combo.length), k = b.phase ? p.tempo ?? 1 : 1;
  b.duel.combo = { pat: i, v, i: 0, t0: t, k };
  b.pats[i] = t + p.every / rate + p.combo[v].at(-1).t;
  ctx.cue({ kind: 'bossCombo', pat: i });
}
function comboStep(ctx, b, e, p, s, k) {
  const t = ctx.st.clock.t, sq = ctx.st.squad, at = t + s.warn * k, base = { pat: b.duel.combo.pat, role: p.role, at, judgeAt: at };
  if (s.charge) {
    const dx = sq.x - e.x, dz = sq.z - e.z, l = Math.hypot(dx, dz) || 1;
    b.acc = 0;
    b.tele.push({ ...base, kind: 'charge', ability: b.slots.charge, x: sq.x, z: sq.z, ox: e.x, oz: e.z, dx: dx / l, dz: dz / l });
    return;
  }
  const lane = (x, kind) => b.tele.push({ ...base, kind, ability: b.slots[p.role], x, z: sq.z, ox: x, oz: e.z, dx: 0, dz: -1, ...(s.feint ? { drop: t + s.feint * k } : {}), ...(s.show ? { hideAt: t + s.show * k } : {}) });
  if (s.aim) lane(clampX(sq.x), 'lane');
  for (const i of s.lanes ?? []) lane(LANES[i], 'lane');
  if (s.light !== undefined) lane(LANES[s.light], 'light');
}
export function comboUpdate(ctx, b, e, d) {
  const u = b.duel, c = u.combo, p = d.patterns[c.pat], steps = p.combo[c.v], t = ctx.st.clock.t;
  b.tele = b.tele.filter(x => !(x.drop && t + 1e-9 >= x.drop));
  while (c.i < steps.length && t + 1e-9 >= c.t0 + steps[c.i].t * c.k) comboStep(ctx, b, e, p, steps[c.i++], c.k);
  if (c.i >= steps.length && !b.tele.length) { u.combo = null; openRest(ctx, b, p.rest, 'combo'); }
}

// ---------------- pattern starts and resolution ----------------
/** Which patterns may start while an act runs: only `mix` basics, one at a time, with a breather. */
export function mixOnly(ctx, b, d) {
  const u = b.duel, act = u?.split ?? u?.wave;
  if (!act) return null;
  const t = ctx.st.clock.t, from = Math.max(u.mixAt, u.wave ? u.wave.at + MIX_FIRST : 0);
  return d.patterns[act.pat].mix === false || b.tele.length || t < from ? 'none' : 'mix';
}
export const noteMix = (ctx, b) => { if (b.duel.split || b.duel.wave) b.duel.mixAt = ctx.st.clock.t + MIX_GAP; };
export function startPounce(ctx, b, e, p) {
  const u = b.duel, sq = ctx.st.squad;
  u.back = e.z; u.hop = { t0: ctx.st.clock.t, air: p.warn, x0: e.x, x1: sq.x, z0: e.z, z1: sq.z + 3.4 };
}
/** A lane the squad is not in: the answer to a scene is never the spot it already stands on. */
function awayLane(ctx) {
  const x = ctx.st.squad.x, own = LANES.reduce((a, l, i) => (Math.abs(l - x) < Math.abs(LANES[a] - x) ? i : a), 0), other = [0, 1, 2].filter(i => i !== own);
  return other[Math.floor(rand(ctx.st.rng.ai) * other.length)];
}
/** A summon resolves: returns the spawn payloads. Bodies get HP and attack for this fight. */
export function sceneSpawns(ctx, b, e, d, x) {
  const p = d.patterns[x.pat], u = b.duel, t = ctx.st.clock.t, hpOf = size => sized(ctx, b, e.maxHp, size) / (ctx.encounterHpScale ?? 1), pick = awayLane(ctx);
  const one = (foe, lane, dz, body) => ({ kind: 'spawn', epoch: ctx.st.clock.epoch, x: LANES[lane], z: e.z - dz, foe, count: 1, spread: 0, role: 'boss:' + d.label, def: b.def, creditRole: 'boss:' + d.label, body });
  const body = (foe, size) => ({ hp: hpOf(size), attack: ctx.def(foe).attack * u.k });
  if (p.scene === 'wall') {
    u.wave = { pat: x.pat, at: t };
    return LANES.map((_, i) => (i === pick ? one(p.weak.foe, i, 2.5, body(p.weak.foe, p.weak)) : one(p.foe, i, 2.5, body(p.foe, p.size))));
  }
  if (p.scene === 'split') {
    ctx.l2.move(b.l2, LANES[pick], e.z);
    u.split = { pat: x.pat, until: t + p.life, acc: 0, find: sized(ctx, b, e.maxHp, p.find), z: e.z };
    return [0, 1, 2].filter(i => i !== pick).map(i => one(p.foe, i, 0, body(p.foe, p.size)));
  }
  return [one(p.foe, pick, 1.5, { ...body(p.foe, p.size), ...(p.recoil ? { recoil: { pat: x.pat, damage: p.recoil.share * e.maxHp, within: p.recoil.within } } : {}) })];
}
/** A thrown body broken near the boss hurts the boss: one ally payload on its position. */
export function recoilPayload(ctx, f, ev) {
  const b = ctx.st.foes.boss, e = b && !b.down ? ctx.l2.body(b.l2) : null;
  if (!f.recoil || !e?.alive || Math.hypot(e.x - ev.x, e.z - ev.z) > f.recoil.within) return null;
  const d = ctx.def(b.def), role = 'boss:' + d.label;
  ctx.cue({ kind: 'bossRecoil', x: ev.x, z: ev.z });
  return { kind: 'event', epoch: ctx.st.clock.epoch, x: e.x, z: e.z, ability: d.patterns[f.recoil.pat].recoil.ability, attack: f.recoil.damage, team: 'ally', role, def: b.def };
}
export const laneStrike = (ctx, b, d, x) => ({ kind: 'event', epoch: ctx.st.clock.epoch, x: x.ox, z: x.oz, ability: x.ability, attack: d.attack * b.duel.k, team: 'enemy', role: 'boss:' + d.label, def: b.def, creditRole: 'boss:' + d.label });

// ---------------- checkpoint ----------------
export function verifyDuel(need, d, boss, now) {
  const u = boss.duel, fin = Number.isFinite, at = 'foes.boss.duel', pat = (i, ok) => Number.isInteger(i) && !!d.patterns[i] && ok(d.patterns[i]);
  if (!d.style) { need(u === undefined, at, 'boss has no duel style'); return; }
  need(!!u && [u.k, u.t0, u.dealt0, u.rest, u.exposed, u.need, u.nextHop, u.mixAt].every(fin), at, 'duel clocks');
  need(u.k >= TROOP_MIN && u.k <= TROOP_MAX && u.t0 <= now + 1e-9 && u.exposed >= 1 && u.exposed <= 4 && (u.back === null || fin(u.back)) && (u.swingAt === null || fin(u.swingAt)), at, 'duel range');
  need(!!u.stand && fin(u.stand.x) && Math.abs(u.stand.x) <= EDGE + 1e-6 && fin(u.stand.t) && u.stand.t <= now + 1e-9 && fin(u.stand.at) && u.stand.at <= now + 1e-9 && Number.isInteger(u.stand.hits) && u.stand.hits >= 0, at + '.stand', 'standing');
  need(u.hop === null || (['t0', 'air', 'x0', 'x1', 'z0', 'z1'].every(k => fin(u.hop[k])) && u.hop.air > 0), at + '.hop', 'jump');
  need(u.wave === null || (pat(u.wave.pat, p => p.kind === 'summon' && !!p.rest) && fin(u.wave.at)), at + '.wave', 'wave');
  need(u.split === null || (pat(u.split.pat, p => p.scene === 'split') && ['until', 'acc', 'find', 'z'].every(k => fin(u.split[k]))), at + '.split', 'split');
  need(u.combo === null || (pat(u.combo.pat, p => p.kind === 'combo' && Array.isArray(p.combo[u.combo.v])) && Number.isInteger(u.combo.i) && u.combo.i >= 0 && u.combo.i <= d.patterns[u.combo.pat].combo[u.combo.v].length && fin(u.combo.t0) && u.combo.k > 0), at + '.combo', 'combo');
}

// ---------------- projection ----------------
/** Read-only facts for the screen: what the boss is doing and what the player can do about it. */
export function duelView(st, l2, def, b) {
  const u = b.duel, t = st.clock.t, d = def(b.def), role = i => d.patterns[i].role, slot = u.swingAt === null ? null : l2.slots(b.l2).find(s => s.ability === b.slots[d.clash]);
  return { stand: u.stand.hits ? standMul(d, u.stand.hits + 1) : 1, rest: u.rest > t ? u.rest - t : 0, act: u.split ? role(u.split.pat) : u.wave ? role(u.wave.pat) : u.combo ? role(u.combo.pat) : null,
    air: u.hop ? Math.min(1, Math.max(0, (t - u.hop.t0) / u.hop.air)) : null,
    swing: slot ? Math.max(u.swingAt, slot.next) - t : null, push: u.swingAt === null ? null : { damage: Math.min(b.acc, u.need), need: u.need } };
}
