// BE — boss duels: a boss whose definition has a `style` fights in its own way (closes in, holds, hops) and runs acts.
// Pure rules on `state.foes.boss.duel`; no content-ID branches. Every number is boss data (bboss.style / patterns).
//   wave   summon pattern with `rest`: the boss is exposed once every summoned body is dead or behind the squad.
//   wall   three moving walls, one weak (or one lane open); split  one or two decoys walk beside the real boss; throw  one body rolls from a lane;
//          roll  one growing body down the squad's own column (a wave: broken or passed, the boss is exposed).
//   advance (style.advance) between acts the boss leaves its line and works through one of its `routes`: stops at middle
//          and close distance, `hits` attacks at each (close strikes at a `close` stop, basics elsewhere); then it walks back.
//   quick  (pattern.quick) a light throw at the squad's spot that fills the time in which the boss warns nothing: while it
//          walks in or back, and while the bodies it sent are still far. The boss keeps walking while it is in the air.
//   pounce the boss jumps at a warned point and lies exposed; combo  an ordered list of lane warnings (kings).
// Summoned bodies are sized by the time this squad needs to break them (`secs` of its measured fire), never more than
// `share` of the boss HP: a weak squad is not walled off, a strong one tears through. Attacks follow the troops that
// entered the arena (sublinear), so a hit means the same at 30 and at 800 soldiers.
import { DT } from '../kernel/contracts.js';
import { keyedRng, rand } from '../kernel/rng.js';
import { EDGE, hitHalf, moveTime, radiusWithCap, SQUAD_DEPTH } from './geometry.js';
import { SQUAD_R_CAP } from './content.js';
import { aimStrike } from './strike-aim.js';

export const LANES = Object.freeze([-10 / 3, 0, 10 / 3]);
export const TROOP_REF = 80, TROOP_EXP = 0.75, TROOP_MIN = 0.35, TROOP_MAX = 8, SLOWEST_KILL = 60;
/** The brawler stops this far in front of its contact distance so both bodies stay readable. */
export const BRAWL_GAP = 2.2;
const RETREAT = 12, ARRIVED = 0.3, STOP_MAX = 6, SWING_WINDUP = 0.9, AFTER_REST = 0.4, MIX_GAP = 2.6, MIX_FIRST = 1;
export function rematchFor(mode, p) {
  const r = p?.rematch;
  return r && mode?.kind === 'campaign' && mode.cycle === r.cycle && mode.level === r.level ? r : null;
}
const clampX = x => Math.max(-EDGE, Math.min(EDGE, x));

// The shared catalog keeps its slot indices for C1, endless and saved casts.
// In C2 only the listed roles may start. A vent shot belongs to the lava
// counter, not the idle-time attack used in the other campaigns.
const fights = {
  'bboss:mid-lost-giant': { roles: ['charge', 'slam'], slam: { first: 2.6, every: 2.9, power: 1.5 } },
  'bboss:desert': { roles: ['charge', 'slam'], charge: { first: 3.5 } },
  'bboss:mid-yeti': { roles: ['snowball', 'stamp'], stamp: { power: 2.3 }, roll: { secs: 2.35, share: .18 } },
  'bboss:snow': { roles: ['rollcall', 'sweep'], sweep: { power: 2.1 } },
  'bboss:mid-mycelium': { roles: ['split', 'volley'] },
  'bboss:forest': { roles: ['split', 'line', 'volley'] },
  'bboss:mid-coal': { roles: ['coal', 'stamp'], stamp: { power: 2.4 }, coal: { secs: 1.4, share: .08 } },
  'bboss:lava': { roles: ['throw', 'pound', 'jab'] },
  'bboss:mid-demolition': { roles: ['wall'], advance: false, wall: { every: 3.4, impact: 2.1, speed: 5, size: { secs: 14, share: 1 } } },
  'bboss:city': { roles: ['wall', 'crush'], wall: { exposed: 1.9 } },
  'bboss:mid-conductor': { roles: ['march'], advance: false, beat: 1.9 },
  'bboss:park': { roles: ['hug'], hug: { first: 1, every: 3.3, power: 2.4 } },
  'bboss:parade': { roles: [], beat: 1 },
  'bboss:last-parade': { roles: ['double'], beat: .92, marchCover: 1, continuous: true, double: { first: 2.5, every: 6.5 } },
};
// These encounters give the squad enough firepower to skip the signature threat.
const earlySlam = { ...fights['bboss:mid-lost-giant'], slam: { first: 1.6, every: 2.6, power: 1.9 } };
const heavyCoal = { ...fights['bboss:mid-coal'], stamp: { power: 2 }, coal: { secs: 2, share: .2, speed: 6, impact: 1.45 } };
// Lower the cost of missed warnings only in the affected encounters.
const softerSlam = { ...fights['bboss:mid-lost-giant'], slam: { first: 2.6, every: 3.6, power: 1 } };
const coalStages = new Set([43, 44, 46, 47, 48, 49, 54]);
const lighterCoal = { ...fights['bboss:mid-coal'], stamp: { power: 1.65 }, coal: { secs: 1.4, share: .08, every: 5, impact: .45 } };
const lighterBeat = { ...fights['bboss:mid-conductor'], beat: 1.15 };
const lighterWall = { ...fights['bboss:mid-demolition'], wall: { ...fights['bboss:mid-demolition'].wall, impact: 1 } };
export const chapterFight = (mode, id) => {
  if (mode?.kind !== 'campaign' || mode.cycle !== 2) return;
  if (id === 'bboss:mid-lost-giant' && (mode.level === 5 || mode.level === 8)) return earlySlam;
  if (id === 'bboss:mid-coal' && mode.level === 50) return heavyCoal;
  if (id === 'bboss:mid-lost-giant' && (mode.level === 6 || mode.level === 9)) return softerSlam;
  if (id === 'bboss:mid-coal' && coalStages.has(mode.level)) return lighterCoal;
  if (id === 'bboss:mid-conductor' && (mode.level === 78 || mode.level === 83 || mode.level === 88)) return lighterBeat;
  if (id === 'bboss:mid-demolition' && mode.level === 56) return lighterWall;
  return fights[id];
};

/** C02-only personality. Keyed by the actual sortie and tick, independent from
 * the existing AI stream that draws safe lanes/decoys. No extra save state. */
export const bossTempo = (ctx,d) => ctx.cfg?.mode?.kind==='campaign' && ctx.cfg.mode.cycle===2 ? d.c02Tempo : undefined;
const tempoDraw = (ctx,role,when) => rand(keyedRng(ctx.cfg.seed,'battle:boss-tempo',ctx.cfg.runId,role,when,Math.round(ctx.st.clock.t/DT)));
/** Vary the next opportunity, not the telegraph/boss ability cooldown. Close
 * stops and combo internals depend on exact clocks; leave these alone. The
 * brawler can vary its first attack, otherwise the close-in clash punishes
 * even an ordinary delayed dodge (C02 L1). */
export function bossInterval(ctx,d,p,base,when) {
  const profile=bossTempo(ctx,d);
  if(!profile||!base||(when==='first'&&!profile.varyOpening)||when==='phase'||p.close||p.kind==='combo')return base;
  const spread=p.quick!==undefined?Math.min(.1,profile.spread):profile.spread;
  return base*(1+(2*tempoDraw(ctx,p.role,when)-1)*spread);
}
/** A bounded later opening allows signature acts to play in different orders. */
export function rhythmDelay(ctx,d,base,when) {
  const jitter=when==='first'?0:bossTempo(ctx,d)?.rhythmJitter??0;
  return base+jitter*(when==='reprise'?.5:1)*(jitter?tempoDraw(ctx,'rhythm',when):0);
}
/** 병력 수에 따라 보스 공격이 얼마나 세지는지의 배수(위아래 한도 있음). */
export const troopScale = n => Math.min(TROOP_MAX, Math.max(TROOP_MIN, (Math.max(1, n) / TROOP_REF) ** TROOP_EXP));
/** Damage dealt so far to foes and bosses, from the run's own ledger. */
function dealt(st) {
  let sum = 0;
  for (const byDef of Object.values(st.stats.damage)) for (const [def, v] of Object.entries(byDef)) if (def.startsWith('bfoe:') || def.startsWith('bboss:')) sum += v;
  return sum;
}
/** bodies: the size of the bodies this fight's scenes bring, instead of the definition's (an encounter option like its HP and attack). */
export const createDuel = (ctx, walk, style, bodies) => ({ ...(bodies ? { bodies: { secs: bodies.secs, share: bodies.share } } : {}), walk, k: troopScale(ctx.st.squad.n), t0: ctx.st.clock.t, dealt0: dealt(ctx.st), rest: 0, exposed: 1, back: null, swingAt: null, need: 0,
  hop: null, nextHop: ctx.st.clock.t + 1.2, adv: null, nextAdv: ctx.st.clock.t + (style?.advance?.first ?? 0), calm: ctx.st.clock.t, split: null, wave: null, combo: null, mixAt: 0 });
/** This squad's fire (HP per second) since the arena opened; a floor keeps a run that has not hit yet sane. */
export function firepower(ctx, b, maxHp) {
  const t = Math.max(1, ctx.st.clock.t - b.duel.t0);
  return Math.max(maxHp / SLOWEST_KILL, (dealt(ctx.st) - b.duel.dealt0) / t);
}
/** Same limits as a pattern's own size (content.js sizeRule). */
export const bodySize = s => !!s && Number.isFinite(s.secs) && s.secs > 0 && s.secs <= 60 && Number.isFinite(s.share) && s.share >= 0.0001 && s.share <= 1;
/** 지금 화력으로 secs초가 걸릴 피해량을 보스 최대 체력의 share 비율 안에서 정한다. */
export const sized = (ctx, b, maxHp, { secs, share }) => Math.max(1, Math.min(share * maxHp, secs * firepower(ctx, b, maxHp)));

/** How much of its own pace the boss keeps now: L2 slows (frost, spores...) and holds act on moveSpeed, whatever the style. */
export const paceOf = (b, e) => e.canMove === false ? 0 : b.duel.walk > 0 ? e.moveSpeed / b.duel.walk : 1;
const phaseOf = (d, b) => (b.phase ? d.phases[b.phase - 1] : null);
export const bossStyle = (d, b) => phaseOf(d, b)?.style ?? d.style ?? null;
/** Damage multiplier on an exposed boss (BA reads it as a base-attack multiplier of every allied source). */
export const bossExposed = ctx => {
  const b = ctx.st.foes?.boss;
  if (b?.rhythm?.at !== undefined && !b.down) {
    const r = ctx.def(b.def).rhythm;
    if (b.rhythm.until === undefined) return chapterFight(ctx.cfg?.mode,b.def)?.marchCover ?? r.cover ?? 1;
    if (b.rhythm.until > ctx.st.clock.t + 1e-9) return r.rest.exposed;
  }
  return b?.duel && !b.down && b.duel.rest > ctx.st.clock.t + 1e-9 ? b.duel.exposed : 1; };
/** 보스가 큰 기술 뒤 빈틈을 보이는 중인지 본다. */
export const exposedNow = (ctx, b) => !!b.duel && ctx.st.clock.t + 1e-9 < b.duel.rest;
/** 보스가 쉬며 더 아프게 맞는 빈틈을 연다. */
export function openRest(ctx, b, rest, why) {
  if (!rest) return;
  const u = b.duel; u.rest = ctx.st.clock.t + rest.time; u.exposed = rest.exposed; b.gapT = Math.max(b.gapT, u.rest + AFTER_REST);
  if (why === 'exhausted') u.exhausted = true; else delete u.exhausted;
  ctx.cue({ kind: 'bossRest', until: u.rest, why });
}
const bodyZ = (ctx, f) => ctx.l2.body(f.l2)?.z ?? -Infinity;
// The extra rematch roll is a separate threat, not another lock on the authored wave or advance.
// Rhythm safety still checks all summoned bodies.
const ahead = ctx => ctx.st.foes.active.some(f => f.origin === 'summon' && !f.independentWave && bodyZ(ctx, f) > ctx.st.squad.z - 0.5);

/** The decoys vanish; `found` = the squad kept its fire on the real one long enough. */
export function endSplit(ctx, b, found) {
  const u = b.duel, d = ctx.def(b.def), i = u.split.pat, p = d.patterns[i], fs = ctx.st.foes;
  for (const f of fs.active) if (f.def === p.foe) { ctx.traceFoe?.('contactConsumed', f); if (ctx.l2.body(f.l2)) ctx.drop(f.l2); }
  fs.active = fs.active.filter(f => f.def !== p.foe);
  b.tele = []; b.rep = null; b.pats[i] = ctx.st.clock.t + (found ? p.rest?.time ?? 0 : 0) + bossInterval(ctx,d,p,p.every,'split-end'); u.back = u.split.z; u.split = null;
  if (found) openRest(ctx, b, p.rest, 'found');
}
/** Boss damage while split: true = consumed here (no stagger build-up). */
export function splitDamage(ctx, b, amount) {
  const s = b.duel?.split;
  if (!s) return false;
  s.acc += amount; // the act ends on the boss's next tick: decoys may still have queued events in this one
  return true;
}
/** A warning drawn from the boss's own spot keeps it standing there; a quick throw (a circle on the ground) does not. */
export const holdsStill = b => b.tele.some(x => !x.quick);
// The first crack stays open until the wave ends. Breaking the opposite side
// drops the ice sheet, consuming only this formation (no kills or death triggers).
function crackIce(ctx, b, p) {
  const wave = b.duel.wave, fs = ctx.st.foes, escort = p.rematch.escort;
  const x = ctx.st.squad.x;
  if (Math.abs(x) < escort.crackX) return;
  if (!wave.crackSide) wave.crackSide = Math.sign(x);
  if (wave.crackSide === Math.sign(x)) return;
  fs.active = fs.active.filter(f => {
    if (f.origin !== 'summon' || (f.def !== p.foe && f.def !== escort.foe)) return true;
    ctx.traceFoe?.('contactConsumed', f);
    ctx.drop(f.l2);
    return false;
  });
  counterFlash(ctx, b, 'shatter');
}

function counterFlash(ctx, b, kind) {
  b.duel.flash = { kind, until: ctx.st.clock.t + 0.8 };
  ctx.cue({ kind: 'bossCounter', action: kind });
}

/** One tick of the running act. 'hold' = the boss does nothing else this tick; 'back' = it walks back to its line (only a
 *  quick throw may start); 'mix' = basics may still join. */
export function actUpdate(ctx, b, e, d) {
  const u = b.duel, t = ctx.st.clock.t, sq = ctx.st.squad, style = bossStyle(d, b), pace = paceOf(b, e);
  if (u.exhausted) delete u.exhausted;
  if (u.flash && t >= u.flash.until) delete u.flash;
  if (u.wave?.row !== undefined) {
    // No stray throws between beats. Keep walking into shotgun range behind the last row.
    const w = u.wave, p = d.patterns[w.pat], r = p.rematch.barrage;
    const keep = sq.z + (w.row === r.gaps.length ? (style.trail ?? r.distance) : r.distance + d.depth);
    // Follow the gap actually advertised by duelView, including the last
    // travelling wall. Keep the same pursuit depth for the earned opening.
    const x=awayFromGap(e.x,LANES[wallGap(r,w,Math.max(0,w.row-1))],style.speed*pace*DT);
    if (x!==e.x || e.z>keep) ctx.l2.move(b.l2,x,e.z>keep?Math.max(keep,e.z-style.speed*pace*DT):e.z);
    if (w.row === r.gaps.length && t + 1e-9 >= w.at + w.row * r.beat &&
        !ctx.st.foes.active.some(f => f.def === p.foe && bodyZ(ctx,f) > sq.z - ctx.def(p.foe).r - SQUAD_DEPTH * SQUAD_R_CAP)) {
      u.wave = null;
      b.pats[w.pat] = t + r.rest.time + bossInterval(ctx,d,p,p.every,'wall-end');
      openRest(ctx, b, { ...r.rest, exposed: chapterFight(ctx.cfg.mode, b.def)?.wall?.exposed ?? r.rest.exposed }, 'exhausted');
    }
    return 'hold';
  }
  if (u.wave?.crackSide !== undefined) crackIce(ctx, b, d.patterns[u.wave.pat]);
  if (u.wave && t > u.wave.at + 0.2 && !ahead(ctx)) {
    const i = u.wave.pat, p = d.patterns[i];
    const every = chapterFight(ctx.cfg.mode, b.def)?.[p.role]?.every ?? p.every;
    u.wave = null;
    b.pats[i] = t + p.rest.time + bossInterval(ctx,d,p,every,'wave-end');
    openRest(ctx, b, p.rest, 'clear');
    if (style?.trail && t + p.rest.time < u.nextAdv) u.back = sq.z + style.keep; // it followed its bodies: the next ones need the road again
    return 'hold';
  }
  if (u.hop) {
    // A slowed boss hops slower; a pounce is an attack and lands on its judged moment.
    const h = u.hop, r = Math.min(1, h.r + (h.strike ? 1 : pace) * DT / h.air);
    h.r = r;
    ctx.l2.move(b.l2, clampX(h.x0 + (h.x1 - h.x0) * r), h.z0 + (h.z1 - h.z0) * r);
    if (r >= 1) { u.hop = null; u.nextHop = t + (style?.every ?? 1.5); }
    return 'hold';
  }
  if (u.split) {
    const s = u.split, p = d.patterns[s.pat];
    // The spore trail moves opposite to the squad. It sees through decoys;
    // dodging or a lane swap pauses the lock without erasing earlier progress.
    const spores = s.spores !== undefined && p.rematch.spores;
    if (spores && Math.abs(e.x + sq.x) <= spores.radius) s.spores += DT;
    const locked = spores && s.spores + 1e-9 >= spores.seconds;
    if (locked) counterFlash(ctx, b, 'reveal');
    const found = locked || s.acc >= s.find;
    if (found || t >= u.split.until) { endSplit(ctx, b, found); return 'hold'; }
    // Exchange lanes only between attacks. Keep the original timer and all damage toward finding the real one.
    if (s.swapped === false && s.acc >= s.find * p.rematch.swapAt && !b.tele.length && !b.rep) {
      const decoy = ctx.st.foes.active.filter(f => f.def === p.foe).map(f => ctx.l2.body(f.l2))
        .filter(a => a?.alive && a.z > sq.z + LANE_CLEAR && Math.abs(a.x - e.x) >= LANE_CLEAR)
        .sort((a, b) => Math.abs(b.x - e.x) - Math.abs(a.x - e.x))[0];
      if (decoy) {
        const x = e.x;
        ctx.l2.place(b.l2, decoy.x, e.z);
        ctx.l2.place(decoy.id, x, decoy.z);
        s.swapped = true;
        return 'mix';
      }
    }
    if (!holdsStill(b) && !b.rep) ctx.l2.move(b.l2, e.x, Math.max(sq.z + 7, e.z - 1.2 * pace * DT));
    return 'mix';
  }
  if (u.back !== null && !holdsStill(b)) {
    const z = Math.min(Math.max(u.back, e.z), e.z + RETREAT * pace * DT);
    ctx.l2.move(b.l2, e.x, z);
    if (z >= u.back - 1e-9) u.back = null;
    return 'back';
  }
  if (!u.wave) return null;
  // The boss follows what it sent down the road instead of watching it from the far end.
  if (style?.trail && !holdsStill(b) && !b.rep) {
    const dx = sq.x - e.x;
    ctx.l2.move(b.l2, clampX(e.x + Math.sign(dx) * Math.min(Math.abs(dx), style.side * 2 * pace * DT)), e.z > sq.z + style.trail ? Math.max(sq.z + style.trail, e.z - style.speed * pace * DT) : e.z);
  }
  return 'mix';
}
// ---------------- quick throws: no free time while the boss walks or its bodies roll ----------------
/** Room to come back: a throw makes the squad leave its lane, so none starts when a body would touch it before it has
 *  returned, or while one is still passing beside it. */
const RETURN = 0.4;
function bodyArrives(ctx, secs) {
  return ctx.st.foes.active.some(f => {
    const e = f.origin === 'summon' ? ctx.l2.body(f.l2, true) : null;
    if (!e?.alive) return false;
    const reach = e.r + SQUAD_DEPTH * SQUAD_R_CAP, dz = e.z - ctx.st.squad.z;
    return dz > -reach && dz < reach + secs * e.moveSpeed;
  });
}
/** Index of the quick pattern that may start now, or -1. `free` = seconds until an attack that needs an empty road is due
 *  (0 = another attack starts now): a throw never takes its turn. */
export function quickDue(ctx, b, d, free) {
  const u = b.duel, t = ctx.st.clock.t;
  if (b.tele.length || b.rep) { u.calm = t; return -1; }
  const i = d.patterns.findIndex(p => p.quick !== undefined && b.slots[p.role] !== undefined);
  if (i < 0 || t + 1e-9 < Math.max(b.pats[i], u.calm + d.patterns[i].quick) || free < d.patterns[i].warn) return -1;
  return bodyArrives(ctx, d.patterns[i].warn + moveTime(LANE_CLEAR) + RETURN) ? -1 : i;
}
// ---------------- advance: the boss leaves its line, attacks from middle and close distance, walks back ----------------
const stopOf = (style, v) => style?.advance?.routes[v.route]?.[v.stop];
const comboDue = (ctx, b, d) => d.patterns.some((p, i) => p.kind === 'combo' && b.slots[p.role] !== undefined && ctx.st.clock.t + 1e-9 >= b.pats[i]);
/** A boss whose advance is due lets the warnings on the road run out first; a king shows its due combo before it leaves. */
export const advanceDue = (ctx, b, d) => chapterFight(ctx.cfg.mode, b.def)?.advance !== false && !b.duel.adv && !!bossStyle(d, b)?.advance && ctx.st.clock.t + 1e-9 >= b.duel.nextAdv && !comboDue(ctx, b, d);
/** Which patterns may start now: 'none' while it walks in (or is about to), 'close' / 'mix' once there, null = its own fight. */
export function advanceOnly(ctx, b, d) {
  const u = b.duel, a = bossStyle(d, b)?.advance;
  if (!u.adv) return !advanceDue(ctx, b, d) ? null : ahead(ctx) ? 'mix' : 'none'; // something it threw is still on the road: it waits, basics go on
  return u.adv.at === null || u.adv.left <= 0 ? 'none' : stopOf(bossStyle(d, b), u.adv).close ? 'close' : 'mix';
}
/** An attack started at a stop of the route counts toward that stop. */
export const noteStop = b => { const v = b.duel.adv; if (v && v.at !== null && v.left > 0) v.left--; };
/** A phase that keeps the same line keeps a running advance; another line calls the boss back to it first. */
export function phaseAdvance(ctx, b, d) {
  const u = b.duel, now = bossStyle(d, b), was = (b.phase > 1 ? d.phases[b.phase - 2].style : null) ?? d.style;
  if (was.kind === now.kind && was.keep === now.keep) return;
  if (u.adv && now.kind === 'hold') u.back = ctx.st.squad.z + now.keep;
  u.adv = null; u.nextAdv = ctx.st.clock.t + (now.advance?.first ?? 0);
}
/** Start, arrival and end of an advance; called while no act, warning or repeat is running. */
export function advanceTick(ctx, b, e, d) {
  const u = b.duel, st = bossStyle(d, b), a = st?.advance, t = ctx.st.clock.t;
  if (!a) return;
  if (!u.adv) {
    if (!advanceDue(ctx, b, d) || ahead(ctx)) return;
    const route = a.routes.length > 1 ? Math.floor(rand(ctx.st.rng.ai) * a.routes.length) : 0;
    u.adv = { route, stop: 0, from: t, at: null, left: a.routes[route][0].hits };
    ctx.cue({ kind: 'bossAdvance', melee: a.routes[route].some(s => s.close) });
    return;
  }
  const v = u.adv, stop = stopOf(st, v);
  // Pass through intermediate stops when this boss has no ranged attack.
  const roles = chapterFight(ctx.cfg.mode, b.def)?.roles;
  if (roles && !stop.close && !d.patterns.some(p => p.mix && roles.includes(p.role))) {
    v.at = t;
    v.left = 0;
  }
  if (v.at === null && Math.abs(e.z - ctx.st.squad.z - stop.keep) <= ARRIVED) { v.at = t; b.gapT = Math.min(b.gapT, t); }
  if (!(v.at !== null && v.left <= 0) && t < v.from + STOP_MAX) return;
  if (v.stop + 1 < a.routes[v.route].length) { v.stop++; Object.assign(v, { from: t, at: null, left: a.routes[v.route][v.stop].hits }); return; }
  u.adv = null; u.nextAdv = t + a.every;
  if (st.kind === 'hold') u.back = ctx.st.squad.z + st.keep;
}
/** A close strike opens the boss only when it hits nothing: the squad (at its real width) left the drawn shape. */
export function closeMissed(ctx, x) {
  const sq = ctx.st.squad, sh = ctx.content.l2.require('l2ability', x.ability).data.shape, body = hitHalf(radiusWithCap(sq.n, SQUAD_R_CAP));
  return sh.kind === 'circle' ? Math.hypot(sq.x - x.x, sq.z - x.z) >= sh.radius.value + body
    : Math.abs(sq.x - x.ox - (sq.z - x.oz) * x.dx / x.dz) >= sh.width.value / 2 + body;
}
/** Movement of a styled boss that is neither acting nor warning. Returns true when a hop started. */
export function styleMove(ctx, b, e, d, reachZ) {
  const u = b.duel, st = bossStyle(d, b), sq = ctx.st.squad, t = ctx.st.clock.t, pace = paceOf(b, e), adv = u.adv ? { ...st.advance, keep: stopOf(st, u.adv).keep } : null, step = (adv ?? st).speed * pace * (st.kind === 'hop' ? st.every + st.air : DT); // a hop covers the ground of its whole cycle
  const goal = st.kind === 'brawl' ? reachZ + BRAWL_GAP : sq.z + (adv ?? st).keep;
  const z = e.z > goal ? Math.max(goal, e.z - step) : st.kind === 'brawl' ? e.z : Math.min(goal, e.z + step);
  if (st.kind === 'hop') {
    if (t < u.nextHop || pace <= 0) return false;
    const near = LANES.reduce((a, x, i) => (Math.abs(x - e.x) < Math.abs(LANES[a] - e.x) ? i : a), 0), other = [0, 1, 2].filter(i => i !== near);
    u.hop = { r: 0, air: st.air, x0: e.x, x1: LANES[other[Math.floor(rand(ctx.st.rng.ai) * other.length)]], z0: e.z, z1: z };
    return true;
  }
  const dx = sq.x - e.x;
  ctx.l2.move(b.l2, clampX(e.x + Math.sign(dx) * Math.min(Math.abs(dx), (adv?.side ?? st.side) * pace * DT)), z);
  return false;
}
/** 근접전 보스가 부대와 맞붙은 거리까지 왔는지 본다. */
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
    const shape = ctx.content.l2.require('l2ability', b.slots.charge).data.shape, live = b.tele.filter(x => x.kind === 'lane').map(x => ({ shape: ctx.content.l2.require('l2ability', x.ability).data.shape, t: x, left: x.judgeAt - t }));
    const aim = aimStrike({ shape, from: e, squad: sq, left: s.warn * k, pending: live });
    if (!aim) return; // no way out from here: the combo ends without its charge
    const dx = aim.x - e.x, dz = aim.z - e.z, l = Math.hypot(dx, dz) || 1;
    b.acc = 0;
    b.tele.push({ ...base, kind: 'charge', ability: b.slots.charge, x: aim.x, z: aim.z, ox: e.x, oz: e.z, dx: dx / l, dz: dz / l });
    return;
  }
  const lane = (x, kind) => b.tele.push({ ...base, kind, ability: b.slots[p.role], x, z: sq.z, ox: x, oz: e.z, dx: 0, dz: -1, ...(s.feint ? { drop: t + s.feint * k } : {}), ...(s.show ? { hideAt: t + s.show * k } : {}) });
  if (s.aim) lane(clampX(sq.x), 'lane');
  for (const i of s.lanes ?? []) lane(LANES[i], 'lane');
  if (s.light !== undefined) lane(LANES[s.light], 'light');
}
/** 연속 공격의 다음 동작을 제때 내고, 모두 끝나면 빈틈을 연다. */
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
/** 분신 · 물결 중에 기존 공격을 냈다면 다음 기존 공격까지 간격을 둔다. */
export const noteMix = (ctx, b) => { if (b.duel.split || b.duel.wave) b.duel.mixAt = ctx.st.clock.t + MIX_GAP; };
/** 보스가 예고한 자리로 뛰어드는 움직임을 시작한다. */
export function startPounce(ctx, b, e, p) {
  const u = b.duel, sq = ctx.st.squad;
  u.back = e.z; u.hop = { r: 0, strike: true, air: p.warn, x0: e.x, x1: b.tele.at(-1).x, z0: e.z, z1: sq.z + 3.4 };
}
/** A lane clear of the squad's body (one always is): the answer to a scene is a place to go to. */
const LANE_CLEAR = 2.9;
function awayLane(ctx) {
  const other = [0, 1, 2].filter(i => Math.abs(LANES[i] - ctx.st.squad.x) >= LANE_CLEAR);
  return other[Math.floor(rand(ctx.st.rng.ai) * other.length)];
}
const jumps = g => g.filter((x,i) => i && Math.abs(x - g[i-1]) === 2).length, middles = g => g.filter(x => x === 1).length;
const orders = new Map();
/** Every order of safe lanes as fair as the authored one: as many beats, a new lane each beat, no more two-lane runs
 *  (one is allowed outside a formation) and no more free middles, at most one fewer. */
export function laneOrders(r) {
  const key = r.gaps.join('') + (r.cover || r.distance ? 'f' : ''), run = Math.max(jumps(r.gaps), key.endsWith('f') ? 0 : 1), free = middles(r.gaps);
  if (!orders.has(key)) {
    let all = [[0],[1],[2]];
    while (all[0].length < r.gaps.length) all = all.flatMap(g => [0,1,2].filter(x => x !== g.at(-1)).map(x => [...g,x]));
    orders.set(key, all.filter(g => jumps(g) <= run && middles(g) <= free && middles(g) >= free - 1));
  }
  return orders.get(key);
}
/** The order of this march. `not`: the lane the last march opened first. */
function drawOrder(ctx, r, not) {
  const all = laneOrders(r).filter(g => g[0] !== not);
  return [...all[Math.floor(rand(ctx.st.rng.ai) * all.length)]];
}
const sameOrder = (r,g) => Array.isArray(g) && laneOrders(r).some(x => x.join() === g.join());
const wallGap = (r,w,i) => w.gaps[i];
// R8 uses the same spawn and contact path as a single wall. Only the empty lane changes.
export function nextWallRow(ctx, b, e, d) {
  const w = b.duel.wave, p = d.patterns[w.pat], r = p.rematch.barrage;
  if (w.row >= r.gaps.length || ctx.st.clock.t + 1e-9 < w.at + w.row * r.beat) return [];
  const gap = wallGap(r,w,w.row++), role = 'boss:' + d.label;
  const body = { hp: e.maxHp / (ctx.encounterHpScale ?? 1), speed: r.speed, attack: ctx.def(p.foe).attack * b.duel.k };
  return LANES.flatMap((x, lane) => lane === gap ? [] : [{ kind: 'spawn', epoch: ctx.st.clock.epoch,
    x, z: ctx.st.squad.z + r.distance, foe: p.foe, count: 1, spread: 0, role, def: b.def, creditRole: role, body }]);
}

/** A summon resolves: returns the spawn payloads. Bodies get HP and attack for this fight. */
export function sceneSpawns(ctx, b, e, d, x) {
  const p = d.patterns[x.pat], u = b.duel, t = ctx.st.clock.t, hpOf = size => sized(ctx, b, e.maxHp, size) / (ctx.encounterHpScale ?? 1), pick = awayLane(ctx);
  const one = (foe, lane, dz, body) => ({ kind: 'spawn', epoch: ctx.st.clock.epoch, x: LANES[lane], z: e.z - dz, foe, count: 1, spread: 0, role: 'boss:' + d.label, def: b.def, creditRole: 'boss:' + d.label, body });
  const fight = chapterFight(ctx.cfg.mode, b.def);
  const body = (foe, size) => ({ hp: hpOf(u.bodies ?? size), attack: ctx.def(foe).attack * u.k * (fight?.[p.role]?.impact ?? 1), ...(fight?.[p.role]?.speed ? { speed: fight[p.role].speed } : {}) });
  const rematch=rematchFor(ctx.cfg.mode,p);
  if (rematch?.barrage) {
    u.wave = { pat: x.pat, at: t, row: 0, gaps: drawOrder(ctx, rematch.barrage) };
    return nextWallRow(ctx, b, e, d);
  }
  if (p.scene === 'wall') {
    u.wave = { pat: x.pat, at: t };
    const row=lead=>LANES.flatMap((_, i) => (i !== pick ? [one(p.foe, i, lead, body(p.foe, fight?.wall?.size ?? p.size))] : p.weak ? [one(p.weak.foe, i, lead, body(p.weak.foe, p.weak))] : []));
    // Two visible rows use the same safe gap. Don't add a row when the boss
    // is already too close to give a full moment to move.
    const lead=rematch?.secondLead;
    return lead&&e.z-2.5-lead>=ctx.st.squad.z+9.5?[...row(2.5+lead),...row(2.5)]:row(2.5);
  }
  if (p.scene === 'split') {
    ctx.l2.move(b.l2, LANES[pick], e.z);
    u.split = { pat: x.pat, until: t + p.life, ...(rematchFor(ctx.cfg.mode, p)?.swapAt ? { swapped: false, spores: 0 } : {}), acc: 0, find: sized(ctx, b, e.maxHp, p.find), z: e.z };
    return [0, 1, 2].filter(i => i !== pick).slice(0, rematch?.copies ?? p.count ?? 2).map(i => one(p.foe, i, 0, body(p.foe, p.size)));
  }
  if (p.scene === 'roll') {
    u.wave = { pat: x.pat, at: t };
    const first=clampX(ctx.st.squad.x), lead=rematch?.secondLead;
    const ball=(lane,dz)=>({...one(p.foe,1,dz,body(p.foe,fight?.roll ?? p.size)),x:lane});
    if (!lead||e.z-2-lead<ctx.st.squad.z+9.5) return [ball(first,2)];
    // Keep a real squad-width escape. If the selected lane would cover all
    // three centres, use another lane (or the original column).
    const valid=LANES.filter(lane=>Math.abs(lane-first)>=LANE_CLEAR&&LANES.some(safe=>Math.abs(safe-first)>=LANE_CLEAR&&Math.abs(safe-lane)>=LANE_CLEAR));
    const second=valid.includes(LANES[pick])?LANES[pick]:valid[0]??first;
    const extra=ball(second,2+lead);
    return [ball(first,2),{...extra,body:{...extra.body,independentWave:true}}];
  }
  const twin = rematchFor(ctx.cfg.mode, p)?.twin;
  const drum = (lane, lead, size = p.size) => one(p.foe, lane, lead, { ...body(p.foe, size), ...(p.recoil ? {
    recoil: { pat: x.pat, damage: (twin?.share ?? p.recoil.share) * e.maxHp, within: p.recoil.within }
  } : {}) });
  if (!twin) {
    if (fight?.coal) {
      return [{ ...drum(1, 1.5, fight.coal), x: clampX(ctx.st.squad.x) }];
    }
    return [drum(pick, 1.5)];
  }
  // One vent stays put until a successful bait. A new pair never moves a live target.
  u.vent ??= { pat: x.pat, x: LANES[pick] };
  // The first rolls down the squad's column. The second starts farther back, on a different lane.
  return [{ ...drum(1, 1.5 + twin.lead, twin.first), x: clampX(ctx.st.squad.x) }, drum(pick, 1.5)];
}
// Resolve the vent against the same locked point and squad width as the quick throw.
// The attack still lands normally. Only a clean dodge sends pressure back at the boss.
export function ventCounter(ctx, b, e, d, x) {
  const v = b.duel.vent, p = d.patterns[v.pat];
  const shape = ctx.content.l2.require('l2ability', x.ability).data.shape;
  if (Math.abs(x.x - v.x) > shape.radius.value || !closeMissed(ctx, x)) return null;
  delete b.duel.vent;
  counterFlash(ctx, b, 'steam');
  const role = 'boss:' + d.label;
  return { kind: 'event', epoch: ctx.st.clock.epoch, x: e.x, z: e.z, ability: p.recoil.ability,
    attack: p.rematch.twin.ventShare * e.maxHp, team: 'ally', role, def: b.def };
}

/** A thrown body broken near the boss hurts the boss: one ally payload on its position. */
export function recoilPayload(ctx, f, ev) {
  const b = ctx.st.foes.boss, e = b && !b.down ? ctx.l2.body(b.l2) : null;
  if (!f.recoil || !e?.alive || Math.hypot(e.x - ev.x, e.z - ev.z) > f.recoil.within) return null;
  const d = ctx.def(b.def), role = 'boss:' + d.label;
  ctx.cue({ kind: 'bossRecoil', x: ev.x, z: ev.z });
  return { kind: 'event', epoch: ctx.st.clock.epoch, x: e.x, z: e.z, ability: d.patterns[f.recoil.pat].recoil.ability, attack: f.recoil.damage, team: 'ally', role, def: b.def };
}
/** 예고선 하나의 판정을 전투 엔진에 넘길 공격 정보로 만든다. */
export const laneStrike = (ctx, b, d, x, power = 1) => ({ kind: 'event', epoch: ctx.st.clock.epoch, x: x.ox, z: x.oz, ability: x.ability, attack: d.attack * power * (b.duel?.k ?? b.rhythm?.scale ?? troopScale(ctx.st.squad.n)), team: 'enemy', role: 'boss:' + d.label, def: b.def, creditRole: 'boss:' + d.label });

// Parade carts use the same beat clock without a duel style.
export function rhythmStart(ctx, d, t, id) {
  return chapterFight(ctx.cfg.mode, id)?.beat && d.rhythm ? { rhythm: { due: t + rhythmDelay(ctx,d,d.rhythm.delay,'first') } } : {};
}
export function sweepX(path, move, x) {
  const {edge} = move.sweep;
  if (x >= edge-1e-9) path.dir = -1;
  else if (x <= -edge+1e-9) path.dir = 1;
  return Math.max(-edge, Math.min(edge, x + path.dir * move.speed * DT));
}
/** The announced safe lane is never the boss's target during a dodge sequence.
 * In a middle gap both ends are equally far; keep the current side, not a random
 * new choice each tick. Lane centres keep the whole boss on the existing road. */
export function awayFromGap(x, gap, distance) {
  const left=LANES[0],right=LANES.at(-1);
  const target=gap===left?right:gap===right?left:x<0?left:right;
  return x+Math.sign(target-x)*Math.min(Math.abs(target-x),distance);
}
export function rhythmTick(ctx, b, e) {
  const q = b.rhythm, u = b.duel, t = ctx.st.clock.t;
  if (!q) return false;
  // Its own attacks come first. A squad that breaks it quickly meets the beats sooner.
  const {below} = ctx.def(b.def).rhythm;
  if (q.at === undefined && below && t < q.due && e.hp <= e.maxHp * below) q.due = t;
  if (t + 1e-9 < q.due) return false;
  if (q.until !== undefined && t + 1e-9 >= q.until) {
    const {reprise} = ctx.def(b.def).rhythm;
    if (reprise && chapterFight(ctx.cfg.mode, b.def)?.beat) b.rhythm = { due: t + rhythmDelay(ctx,ctx.def(b.def),reprise,'reprise'), last: q.gaps[0] };
    else delete b.rhythm;
    return false;
  }
  if (q.at === undefined) {
    if (b.tele.length || b.rep || u?.wave || u?.split || u?.combo || u?.hop || u?.swingAt != null) return false;
    // Drain the previous cast before another throw can claim the next opening.
    // A volley may have resolved its warning but still be in flight in L2.
    // Do not advertise a safe lane until the old fixed-area damage has landed.
    if (ctx.l2.fixedCircleAreas(undefined, b.l2).length) return true;
    if (ctx.st.foes.active.some(f => f.origin === 'summon' && bodyZ(ctx,f) > ctx.st.squad.z - 2.5)) return true;
    q.at = t;
    q.row = 0;
    q.gaps = drawOrder(ctx, ctx.def(b.def).rhythm, q.last);
    delete q.last;
    if (!u) q.scale = troopScale(ctx.st.squad.n);
    if (b.sweep) b.sweep.zones = [];
  }
  // Advance behind the warning so even the shortest weapon can reach the resting boss.
  const limit = ctx.st.squad.z + 13;
  if (q.until === undefined) {
    // Follow the fixed safe-lane order, not the player's actual position. Use
    // the existing advance pace (5m/s) while the special sequence plays.
    // The cart resumes its usual slower sweep and trail outside the march.
    const d=ctx.def(b.def);
    const x=awayFromGap(e.x,gapX(d.rhythm,q,q.row),5*DT);
    if (b.sweep&&x!==e.x) b.sweep.dir=Math.sign(x-e.x);
    if (x !== e.x || e.z > limit) ctx.l2.move(b.l2, x, Math.min(e.z, Math.max(limit, e.z - 5 * DT)));
  }
  if (u) u.calm = t;
  return true;
}
const gapX = (r,q,i) => LANES[wallGap(r,q,i)];
// Row indices are zero-based. The pause belongs to neither warning.
const beatLength = (r,i) => r.finale && i >= 4 ? r.finale.beat : r.beat;
const beatStart = (r,i) => r.finale && i >= 4
  ? 4*r.beat + r.finale.pause + (i-4)*r.finale.beat : i*r.beat;
const beatEnd = (r,i) => beatStart(r,i) + beatLength(r,i);
// Both the warning and the damage read the same two lanes and the same expiry.
export function rhythmLines(st, b, d) {
  const q = b?.rhythm;
  if (q?.at === undefined || q.until !== undefined || b.down) return [];
  const r = d.rhythm, z = st.squad.z, at = q.at + beatEnd(r,q.row);
  if (st.clock.t + 1e-9 < q.at + beatStart(r,q.row)) return [];
  return LANES.filter(x => x !== gapX(r,q,q.row)).map(x => ({
    kind:'lane', ability:r.ability, x, z, ox:x, oz:z+14, dx:0, dz:-1, at
  }));
}
export function rhythmHits(ctx,b,d) {
  const lines = rhythmLines(ctx.st,b,d), t = ctx.st.clock.t;
  if (!lines.length || t + 1e-9 < lines[0].at) return [];
  const q = b.rhythm, r = d.rhythm;
  ctx.cue({kind:'bossBeat', ability:r.ability});
  if (++q.row === r.gaps.length) {
    if(chapterFight(ctx.cfg.mode,b.def)?.continuous){
      // The finale has no idle/exposed phase. Alternate the complete march
      // with the existing aimed-strike pattern before the next march; a
      // repeat may be declined by the ordinary fair-warning check.
      b.rhythm={due:t+r.reprise,last:q.gaps[0]};
      const pair=d.patterns.findIndex(p=>p.role==='double');
      if(pair>=0)b.pats[pair]=t;
      b.gapT=t;
    }else{
      q.until = t + r.rest.time;
      b.gapT = Math.max(b.gapT, q.until + AFTER_REST);
      ctx.cue({kind:'bossRest', until:q.until, why:'exhausted'});
    }
  }
  // The squad is a single target. Both columns have the same width and depth,
  // so the nearer column covers every hit, including a squad straddling the seam.
  if (r.cover) {
    const x = ctx.st.squad.x;
    const nearest = lines.reduce((a,b) => Math.abs(a.x-x) <= Math.abs(b.x-x) ? a : b);
    return [laneStrike(ctx,b,d,nearest,r.power * (chapterFight(ctx.cfg.mode, b.def)?.beat ?? 1))];
  }
  return lines.map(x => laneStrike(ctx,b,d,x,r.power));
}
export function rhythmView(st,b,d) {
  const q = b.rhythm, r = d.rhythm, t = st.clock.t;
  if (q?.at === undefined) return {};
  if (q.until !== undefined) return { counter:{kind:'exhausted'}, rest:Math.max(0,q.until-t) };
  const elapsed = t - q.at - beatStart(r,q.row);
  if (elapsed < -1e-9) return {counter:{kind:'intermission', x:gapX(r,q,q.row)}, rest:0};
  return {counter:{kind:'barrage', ...(r.cover ? {march:true} : {}), name:r.name, theme:r.ability.split('-').at(-1), row:q.row+1, total:r.gaps.length,
    x:gapX(r,q,q.row), next:q.row+1<r.gaps.length ? gapX(r,q,q.row+1) : null,
    progress:Math.max(0,Math.min(1,elapsed/beatLength(r,q.row)))}, rest:0};
}

// ---------------- checkpoint ----------------
export function verifyDuel(need, d, boss, now, mode) {
  const u = boss.duel, fin = Number.isFinite, at = 'foes.boss.duel', pat = (i, ok) => Number.isInteger(i) && !!d.patterns[i] && ok(d.patterns[i]);
  const q = boss.rhythm, r = d.rhythm;
  if (q !== undefined) {
    need(q && r && mode?.kind === 'campaign' && mode.cycle === 2 && fin(q.due) && q.due <= now+Math.max(r.delay+(d.c02Tempo?.rhythmJitter??0),(r.reprise??0)+(d.c02Tempo?.rhythmJitter??0)*.5)+1e-9, 'foes.boss.rhythm','beat start');
    if (q.at === undefined) need(Object.keys(q).every(k => k === 'due' || (k === 'last' && r.reprise && LANES[q.last] !== undefined)),'foes.boss.rhythm','waiting');
    else {
      const elapsed = now-q.at, end = beatEnd(r,r.gaps.length-1);
      need(u ? q.scale === undefined : fin(q.scale) && q.scale >= TROOP_MIN && q.scale <= TROOP_MAX, 'foes.boss.rhythm','march strength');
      need(fin(q.at) && q.at+1e-9>=q.due && elapsed>=0 && q.last===undefined && sameOrder(r,q.gaps) && !boss.tele.length && !boss.rep &&
        Number.isInteger(q.row) && q.row>=0 && (q.row<r.gaps.length ?
          q.until===undefined && (q.row===0 || elapsed+1e-9>=beatEnd(r,q.row-1)) && elapsed<beatEnd(r,q.row)+1e-9 :
          q.row===r.gaps.length && fin(q.until) && Math.abs(q.until-q.at-end-r.rest.time)<DT+1e-9 && q.until>=now-1e-9 && elapsed+1e-9>=end),
        'foes.boss.rhythm','beat timing');
    }
  }
  if (!d.style) { need(u === undefined, at, 'boss has no duel style'); return; }
  need(!!u && fin(u.walk) && u.walk >= 0 && [u.k, u.t0, u.dealt0, u.rest, u.exposed, u.need, u.nextHop, u.mixAt, u.calm].every(fin) && u.calm <= now + 1e-9, at, 'duel clocks');
  need(u.bodies === undefined || (Object.keys(u.bodies).sort().join() === 'secs,share' && bodySize(u.bodies)), at + '.bodies', 'body size');
  need(u.k >= TROOP_MIN && u.k <= TROOP_MAX && u.t0 <= now + 1e-9 && u.exposed >= 1 && u.exposed <= 4 && (u.back === null || fin(u.back)) && (u.swingAt === null || fin(u.swingAt)), at, 'duel range');
  need(u.hop === null || (['r', 'air', 'x0', 'x1', 'z0', 'z1'].every(k => fin(u.hop[k])) && u.hop.air > 0 && u.hop.r >= 0 && u.hop.r <= 1 && (u.hop.strike === undefined || u.hop.strike === true)), at + '.hop', 'jump');
  need(Number.isFinite(u.nextAdv) && (u.adv === null || (!!stopOf(boss.phase ? d.phases[boss.phase - 1]?.style ?? d.style : d.style, u.adv) && fin(u.adv.from) && (u.adv.at === null || fin(u.adv.at)) && Number.isInteger(u.adv.left) && u.adv.left >= 0)), at + '.adv', 'advance');
  need(u.wave === null || (pat(u.wave.pat, p => p.kind === 'summon' && !!p.rest) && fin(u.wave.at)), at + '.wave', 'wave');
  need(u.split === null || (pat(u.split.pat, p => p.scene === 'split') && ['until', 'acc', 'find', 'z'].every(k => fin(u.split[k]))), at + '.split', 'split');
  if (u.wave) {
    const barrage = rematchFor(mode, d.patterns[u.wave.pat])?.barrage;
    need(barrage ? sameOrder(barrage,u.wave.gaps) && Number.isInteger(u.wave.row) && u.wave.row >= 1 && u.wave.row <= barrage.gaps.length &&
      u.wave.at + (u.wave.row - 1) * barrage.beat <= now + 1e-9 : u.wave.row === undefined && u.wave.gaps === undefined, at + '.wave.row', 'wall beat');
    const escort = rematchFor(mode, d.patterns[u.wave.pat])?.escort;
    need(escort ? [-1, 0, 1].includes(u.wave.crackSide) : u.wave.crackSide === undefined, at + '.wave.crackSide', 'ice crack');
  }
  if (u.exhausted !== undefined) need(u.exhausted === true && d.patterns.some(p => rematchFor(mode, p)?.barrage), at + '.exhausted', 'wall recovery');
  if (u.vent !== undefined) need(u.vent && LANES.includes(u.vent.x) && pat(u.vent.pat, p => !!rematchFor(mode, p)?.twin), at + '.vent', 'steam vent');
  if (u.flash !== undefined) need(u.flash && ['shatter','reveal','steam'].includes(u.flash.kind) && fin(u.flash.until) && u.flash.until <= now + 0.8 + 1e-9, at + '.flash', 'counter feedback');
  if (u.split) {
    const spores = rematchFor(mode, d.patterns[u.split.pat])?.spores;
    need(spores ? fin(u.split.spores) && u.split.spores >= 0 && u.split.spores < spores.seconds : u.split.spores === undefined, at + '.split.spores', 'spore trail');
    const swap = rematchFor(mode, d.patterns[u.split.pat])?.swapAt;
    need(swap ? typeof u.split.swapped === 'boolean' : u.split.swapped === undefined, at + '.split.swapped', 'rematch swap');
  }
  need(u.combo === null || (pat(u.combo.pat, p => p.kind === 'combo' && Array.isArray(p.combo[u.combo.v])) && Number.isInteger(u.combo.i) && u.combo.i >= 0 && u.combo.i <= d.patterns[u.combo.pat].combo[u.combo.v].length && fin(u.combo.t0) && u.combo.k > 0), at + '.combo', 'combo');
}

// ---------------- projection ----------------
/** Read-only facts for the screen: what the boss is doing and what the player can do about it. */
export function duelView(st, l2, def, b, mode, content) {
  const u = b.duel, t = st.clock.t, d = def(b.def), role = i => d.patterns[i].role, slot = u.swingAt === null ? null : l2.slots(b.l2).find(s => s.ability === b.slots[d.clash]);
  const close = u.adv && stopOf(bossStyle(d, b), u.adv).close ? d.patterns.findIndex(p => p.close && b.slots[p.role] !== undefined) : -1;
  const escort = u.wave && rematchFor(mode, d.patterns[u.wave.pat])?.escort;
  const tactic = u.split?.swapped ? 'swapped' : u.split?.swapped === false ? 'swap' :
    escort && st.foes.active.some(f => f.def === escort.foe) ? 'escort' :
    st.foes.active.filter(f => f.recoil && rematchFor(mode, d.patterns[f.recoil.pat])?.twin).length >= 2 ? 'twin' : null;
  let counter;
  if (u.wave?.row !== undefined) {
    const w = u.wave, r = d.patterns[w.pat].rematch.barrage;
    counter = { kind: 'barrage', row: w.row, total: r.gaps.length, x: LANES[wallGap(r,w,w.row-1)],
      next: w.row < r.gaps.length ? LANES[wallGap(r,w,w.row)] : null, progress: Math.min(1,(t - w.at) / r.beat - w.row + 1) };
  } else if (u.rest > t && u.exhausted) counter = { kind: 'exhausted' };
  else if (u.flash?.until > t) counter = { kind: u.flash.kind, left: u.flash.until - t };
  else if (escort) counter = { kind: 'ice', x: escort.crackX, side: u.wave.crackSide };
  else if (u.split?.spores !== undefined) {
    const m = d.patterns[u.split.pat].rematch.spores;
    counter = { kind: 'spores', x: -st.squad.x, progress: u.split.spores / m.seconds,
      aligned: Math.abs(l2.body(b.l2).x + st.squad.x) <= m.radius };
  } else if (u.vent) {
    const aimed = b.tele.some(x => x.quick && Math.abs(x.x - u.vent.x) <= content.l2.require('l2ability', x.ability).data.shape.radius.value);
    counter = { kind: 'vent', x: u.vent.x, aimed };
  }
  return { ...(counter ? { counter } : {}), ...(tactic ? { tactic } : {}), rest: u.rest > t ? u.rest - t : 0, act: close >= 0 ? role(close) : u.split ? role(u.split.pat) : u.wave ? role(u.wave.pat) : u.combo ? role(u.combo.pat) : null,
    air: u.hop ? u.hop.r : null,
    swing: slot ? Math.max(u.swingAt, slot.next) - t : null, push: u.swingAt === null ? null : { damage: Math.min(b.acc, u.need), need: u.need } };
}
