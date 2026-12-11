/** U05-boss — boss walk/clash, phases and pattern timers/warnings/judgments (DIP-04 §5, tick step 13).
 * Canonical meaning is DIP-04 §5 (2026-12-11 사용자 확인, PR #261). Ported from legacy bossUpdate /
 * bossPatUpdate / spitsUpdate (squad/assets/core.js @ 750602fb L5696~5860, L5555~5625, L4581) with the
 * constants in ./constants.ts. Not ported: enrage ×1.25 walk / ×0.8 slam (no catalog field), the pattern
 * bosses' knockback (BOSS_KNOCK) and charge block (CH.block/push), the lane snap of legacy slam/charge
 * zones (the catalog gives the zone width), the boss x lerp to the lane centre during a dash.
 * Rules:
 *  - walk: x drifts toward the squad x by ≤ BOSS_TRACK·DT, clamped to ±min(BOSS_X_MAX, edge). While no charge
 *    is warned/dashing, z steps toward reach = squadZ + SQUAD_DEPTH·R + BOSS_REACH_FRAC·radius at walkSpeed.
 *    On a tick that starts at or inside reach (and not dashing) the boss clashes: the attack in progress is
 *    cancelled, and it stomps CLASH_FIRST later and every CLASH_EVERY after for ceil(CLASH_FRAC·n) + CLASH_ADD
 *    troops. While clashed the pattern timers are frozen;
 *  - stun (after a missed charge): no walk, no clash, no patterns; shots in flight still land;
 *  - ONE attack (slam / charge / barrage) at a time: an attack pattern whose timer is due waits while an
 *    attack is in progress or a shot is in flight, and never starts on the tick an attack ends (legacy busy
 *    L5815). Its timer restarts at everySec when the attack ends. summon and shield act on their own timers;
 *  - an attack is judged as shown: zone and cost are fixed when it starts, it survives a phase change;
 *    entering a phase restarts that phase's timers at everySec;
 *  - warning time = max(warnSec, slamFairWarn(...)) for slam/charge and max(warnSec, rangeFairWarn(...))
 *    for each barrage shot, so data can never ask for a dodge faster than the fairness rule allows;
 *  - slam: squad x, or with probability SLAM_OTHER a spot width + SLAM_EDGE·R toward the road centre (one RNG
 *    call per slam); hit when the squad centre is in slamZone at judgment;
 *  - charge: zone squad x ± hitHalfWidth; needs z − reach > CHARGE_MIN_DIST to start; the boss holds during the
 *    warning, then dashes to reach at `speed` m/s and is judged on arrival: hit → it stays at reach (clash next
 *    tick); miss → it stops CHARGE_NEAR short and is stunned CHARGE_MISS_STUN;
 *  - barrage: `shots` shots thrown at the squad x, the first the tick after it starts, then every gapSec;
 *    each lands its warning time later and hits when the squad body (±hitHalf(R)) overlaps x ± radius.
 * Pure: the only randomness is ctx.random (the session's battle RNG); inputs are never mutated.
 */
import type { Catalog } from "../../contracts/catalog.ts";
import {
  BOSS_REACH_FRAC, BOSS_TRACK, BOSS_X_MAX, CHARGE_MIN_DIST, CHARGE_MISS_STUN, CHARGE_NEAR,
  CLASH_ADD, CLASH_EVERY, CLASH_FIRST, CLASH_FRAC, DT, EPS, SLAM_EDGE, SLAM_OTHER, SQUAD_DEPTH,
} from "./constants.ts";
import { EXIT_MARGIN, hitHalf, rangeFairWarn, slamFairWarn, slamZone } from "./move.ts";

export type BossDef = Catalog["bosses"][number];
type Pattern = BossDef["phases"][number]["patterns"][number];
export type PatternKind = Pattern["kind"];
type Slot = Readonly<{ phase: number; index: number; cost: number }>;
/** The attack in progress (pattern `index` of `phase`). slam/charge: aimed at x, zone [x0, x1], seconds left
 * of the warning (charge "dash": warning over, moving at `speed`). barrage: shots left, seconds to the next. */
export type BossAttack =
  | (Slot & Readonly<{ kind: "slam"; left: number; x: number; x0: number; x1: number }>)
  | (Slot & Readonly<{ kind: "charge"; stage: "warn" | "dash"; left: number; x: number; x0: number; x1: number; speed: number }>)
  | (Slot & Readonly<{ kind: "barrage"; shotsLeft: number; nextIn: number; gapSec: number; radius: number; warnSec: number }>);
/** A barrage shot in flight: lands at x ± r after `left` seconds. */
export type BossSpit = Readonly<{ x: number; r: number; left: number; cost: number }>;
export type BossState = Readonly<{
  bossId: string; x: number; z: number; hp: number; maxHp: number;
  phase: number; timers: readonly number[]; attack: BossAttack | null; spits: readonly BossSpit[];
  clash: boolean; clashCd: number; stunLeft: number;
  shieldLeft: number; shieldFrac: number; crownBroken: boolean;
}>;
export type BossCtx = Readonly<{ squadX: number; vx: number; squadZ: number; count: number; R: number; edge: number; random: () => number }>;
export type BossEvent =
  | Readonly<{ kind: "phase"; phase: number }>
  | Readonly<{ kind: "warn"; pattern: PatternKind; x: number; x0: number; x1: number; sec: number }>
  | Readonly<{ kind: "strike"; pattern: PatternKind; x0: number; x1: number; hit: boolean; loss: number }>
  | Readonly<{ kind: "clash" }>
  | Readonly<{ kind: "stomp"; loss: number }>
  | Readonly<{ kind: "summon"; enemyId: string; xs: readonly number[]; z: number }>
  | Readonly<{ kind: "shield"; durationSec: number }>
  | Readonly<{ kind: "crown-break" }>;

export const SUPPORTED_BOSS_PATTERNS: ReadonlySet<PatternKind> = new Set<PatternKind>(["slam", "charge", "barrage", "summon", "shield"]);
/** Pattern kinds this boss uses that the engine does not implement yet (sorted, unique). */
export function unsupportedBossPatterns(def: BossDef): PatternKind[] {
  const out = new Set<PatternKind>();
  for (const ph of def.phases) for (const p of ph.patterns) if (!SUPPORTED_BOSS_PATTERNS.has(p.kind)) out.add(p.kind);
  return [...out].sort();
}
/** Current phase: the LAST phase whose belowHpFrac ≥ hp/maxHp (phases sorted by belowHpFrac desc — compiler). */
export function bossPhaseIndex(def: BossDef, hp: number, maxHp: number): number {
  const f = maxHp > 0 ? hp / maxHp : 0;
  let idx = 0;
  def.phases.forEach((p, i) => { if (f <= p.belowHpFrac) idx = i; });
  return idx;
}
const freshTimers = (def: BossDef, phase: number): number[] => def.phases[phase]!.patterns.map(p => p.everySec);

export function initBoss(def: BossDef, x: number, z: number): BossState {
  if (!(def.hp > 0)) throw new RangeError(`boss ${def.id} hp`);
  return {
    bossId: def.id, x, z, hp: def.hp, maxHp: def.hp, phase: 0,
    timers: freshTimers(def, 0), attack: null, spits: [], clash: false, clashCd: 0, stunLeft: 0,
    shieldLeft: 0, shieldFrac: 0, crownBroken: false,
  };
}

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
/** Clash distance: the boss stops (and clashes) when its z reaches this. */
export function bossReach(def: BossDef, squadZ: number, R: number): number {
  return squadZ + SQUAD_DEPTH * R + BOSS_REACH_FRAC * def.radius;
}
/** Squad-centre range a barrage shot at x ± r hits (strict: the body must overlap). */
export function spitRange(x: number, r: number, R: number): [number, number] {
  const H = hitHalf(R);
  return [x - r - H, x + r + H];
}

export type NoExitPattern = Readonly<{ phase: number; index: number; kind: "slam" | "charge" | "barrage"; width: number }>;
/** DIP-04 §5 회피 가능성 (PR #268 ⑦ P1-5): the slam/charge/barrage patterns whose squad-centre hit width W at
 * squad radius R leaves no exit inside ±edge (needs W + 2·EXIT_MARGIN ≤ 2·edge). With that width one exit stays on
 * the road wherever the zone is placed. W grows with R, so callers pass the largest R the squad can reach. */
export function bossNoExit(def: BossDef, edge: number, R: number): NoExitPattern[] {
  const out: NoExitPattern[] = [];
  def.phases.forEach((ph, phase) => ph.patterns.forEach((p, index) => {
    const width = p.kind === "slam" ? p.width + 2 * SLAM_EDGE * R
      : p.kind === "charge" ? 2 * def.hitHalfWidth + 2 * SLAM_EDGE * R
      : p.kind === "barrage" ? 2 * (p.radius + hitHalf(R)) : null;
    if (width !== null && width + 2 * EXIT_MARGIN > 2 * edge + EPS) out.push({ phase, index, kind: p.kind as NoExitPattern["kind"], width });
  }));
  return out;
}

/** One boss tick (DIP-04 §5 update). Call only while the boss is alive (hp > 0). */
export function stepBoss(b: BossState, def: BossDef, ctx: BossCtx): { boss: BossState; events: BossEvent[] } {
  const events: BossEvent[] = [];
  let { phase, shieldLeft, shieldFrac, crownBroken, x, z, clash, clashCd, stunLeft } = b;
  let timers = [...b.timers];
  let attack = b.attack;
  const busy = attack !== null || b.spits.length > 0;   // attack state at tick start (legacy busy)
  const done = (): { boss: BossState; events: BossEvent[] } => {
    if (def.crownBreak && !crownBroken && b.hp <= 0.5 * b.maxHp) { crownBroken = true; events.push({ kind: "crown-break" }); }
    return { boss: { ...b, x, z, phase, timers, attack, spits, clash, clashCd, stunLeft, shieldLeft, shieldFrac, crownBroken }, events };
  };
  // phase by hp (an attack in progress is kept)
  const want = bossPhaseIndex(def, b.hp, b.maxHp);
  if (want !== phase) { phase = want; timers = freshTimers(def, phase); events.push({ kind: "phase", phase }); }
  // shield duration
  if (shieldLeft > 0) { shieldLeft -= DT; if (shieldLeft <= EPS) { shieldLeft = 0; shieldFrac = 0; } }
  // track the squad x (legacy L5763~5765)
  const lim = Math.min(BOSS_X_MAX, ctx.edge), m = BOSS_TRACK * DT, d = ctx.squadX - x;
  x = clamp(x + (d > m ? m : d < -m ? -m : d), -lim, lim);
  // shots in flight land (legacy spitsUpdate: also while stunned or clashed)
  const spits: BossSpit[] = [];
  for (const sp of b.spits) {
    const left = sp.left - DT;
    if (left > EPS) { spits.push({ ...sp, left }); continue; }
    const [lo, hi] = spitRange(sp.x, sp.r, ctx.R);
    const hit = ctx.squadX > lo && ctx.squadX < hi;
    events.push({ kind: "strike", pattern: "barrage", x0: lo, x1: hi, hit, loss: hit ? sp.cost : 0 });
  }
  const reach = bossReach(def, ctx.squadZ, ctx.R);
  // stunned: nothing else this tick (legacy L5767)
  if (stunLeft > 0) { stunLeft -= DT; if (stunLeft > EPS) return done(); stunLeft = 0; }
  // walk, or clash once at reach (legacy L5768~5778)
  const charging = attack !== null && attack.kind === "charge";
  if (z > reach) {
    if (!charging) z = Math.max(reach, z - def.walkSpeed * DT);
  } else if (!clash && !(charging && attack!.kind === "charge" && attack!.stage === "dash")) {
    clash = true; attack = null; clashCd = CLASH_FIRST;
    events.push({ kind: "clash" });
  }
  if (clash) {
    clashCd -= DT;
    if (clashCd <= EPS) { clashCd = CLASH_EVERY; events.push({ kind: "stomp", loss: Math.ceil(CLASH_FRAC * ctx.count) + CLASH_ADD }); }
    return done();
  }
  // the attack in progress
  let judged = -1;                                 // pattern whose attack ended this tick: its timer restarts at everySec
  const end = (a: BossAttack): void => {
    if (a.phase === phase) { timers[a.index] = def.phases[phase]!.patterns[a.index]!.everySec; judged = a.index; }
    attack = null;
  };
  if (attack !== null) {
    const a: BossAttack = attack;
    if (a.kind === "slam") {
      const left = a.left - DT;
      if (left > EPS) attack = { ...a, left };
      else {
        const [lo, hi] = slamZone(a.x0, a.x1, ctx.R);
        const hit = ctx.squadX >= lo && ctx.squadX <= hi;
        events.push({ kind: "strike", pattern: "slam", x0: a.x0, x1: a.x1, hit, loss: hit ? a.cost : 0 });
        end(a);
      }
    } else if (a.kind === "charge") {
      if (a.stage === "warn") {
        const left = a.left - DT;
        attack = left > EPS ? { ...a, left } : { ...a, left: 0, stage: "dash" };
      } else {
        z = Math.max(reach, z - a.speed * DT);
        if (z <= reach + EPS) {
          const [lo, hi] = slamZone(a.x0, a.x1, ctx.R);
          const hit = ctx.squadX >= lo && ctx.squadX <= hi;
          events.push({ kind: "strike", pattern: "charge", x0: a.x0, x1: a.x1, hit, loss: hit ? a.cost : 0 });
          if (hit) z = reach;
          else { z = reach + CHARGE_NEAR; stunLeft = CHARGE_MISS_STUN; }
          end(a);
        }
      }
    } else {
      if (a.shotsLeft > 0) {
        const nextIn = a.nextIn - DT;
        if (nextIn > EPS) attack = { ...a, nextIn };
        else {
          const [lo, hi] = spitRange(ctx.squadX, a.radius, ctx.R);
          const sec = Math.max(a.warnSec, rangeFairWarn(ctx.squadX, ctx.vx, lo, hi, hi - lo, ctx.edge));
          spits.push({ x: ctx.squadX, r: a.radius, left: sec, cost: a.cost });
          events.push({ kind: "warn", pattern: "barrage", x: ctx.squadX, x0: lo, x1: hi, sec });
          attack = { ...a, shotsLeft: a.shotsLeft - 1, nextIn: a.gapSec };
        }
      } else if (spits.length === 0) end(a);       // every shot has landed
    }
  }
  // pattern timers of the current phase, in data order
  const patterns = def.phases[phase]!.patterns;
  patterns.forEach((p, i) => {
    if (i === judged || (attack !== null && attack.phase === phase && attack.index === i)) return;   // in progress or just ended
    timers[i] = timers[i]! - DT;
    if (timers[i]! > EPS) return;
    if (!SUPPORTED_BOSS_PATTERNS.has(p.kind)) throw new TypeError(`boss pattern ${p.kind} not implemented`);
    switch (p.kind) {
      case "slam": {
        if (busy || attack !== null) return;         // due, waits for the attack in progress to end (legacy busy)
        let ax = ctx.squadX;
        // one RNG call per slam warning (fixed call site — determinism rule DIP-04 §4)
        if (ctx.random() < SLAM_OTHER) ax = clamp(ctx.squadX + (ctx.squadX > 0 ? -1 : 1) * (p.width + SLAM_EDGE * ctx.R), -ctx.edge, ctx.edge);
        const x0 = ax - p.width / 2, x1 = ax + p.width / 2;
        const sec = Math.max(p.warnSec, slamFairWarn(ctx.squadX, ctx.vx, ctx.R, x0, x1, x1 - x0, ctx.edge));
        attack = { kind: "slam", phase, index: i, cost: p.cost, left: sec, x: ax, x0, x1 };
        events.push({ kind: "warn", pattern: "slam", x: ax, x0, x1, sec });
        break;
      }
      case "charge": {
        if (busy || attack !== null || !(z - reach > CHARGE_MIN_DIST + EPS)) return;   // legacy minD (roster.js L602)
        const x0 = ctx.squadX - def.hitHalfWidth, x1 = ctx.squadX + def.hitHalfWidth;
        const sec = Math.max(p.warnSec, slamFairWarn(ctx.squadX, ctx.vx, ctx.R, x0, x1, x1 - x0, ctx.edge));
        attack = { kind: "charge", stage: "warn", phase, index: i, cost: p.cost, left: sec, x: ctx.squadX, x0, x1, speed: p.speed };
        events.push({ kind: "warn", pattern: "charge", x: ctx.squadX, x0, x1, sec });
        break;
      }
      case "barrage": {
        if (busy || attack !== null) return;
        attack = { kind: "barrage", phase, index: i, cost: p.cost, shotsLeft: p.shots, nextIn: 0, gapSec: p.gapSec, radius: p.radius, warnSec: p.warnSec };
        break;
      }
      case "summon": {
        timers[i] = p.everySec;
        const xs: number[] = [];
        for (let k = 0; k < p.count; k++) xs.push(-ctx.edge + 2 * ctx.edge * ctx.random());
        events.push({ kind: "summon", enemyId: p.enemyId, xs, z: z - def.radius });
        break;
      }
      case "shield":
        timers[i] = p.everySec;
        shieldLeft = p.durationSec; shieldFrac = p.absorbFrac;
        events.push({ kind: "shield", durationSec: p.durationSec });
        break;
      default: throw new TypeError(`boss pattern ${(p as Pattern).kind} not implemented`);
    }
  });
  return done();
}

/** Squad damage to the boss; an active shield absorbs shieldFrac of it. dealt is capped at remaining hp. */
export function damageBoss(b: BossState, dmg: number): { boss: BossState; dealt: number } {
  if (!(dmg >= 0)) throw new RangeError("damage");
  const dealt = Math.min(Math.max(0, b.hp), dmg * (b.shieldLeft > 0 ? 1 - b.shieldFrac : 1));
  const hp = b.hp - dealt;
  return { boss: { ...b, hp: hp <= 0 ? 0 : hp }, dealt };
}
/** Kind of the attack in progress (projection `boss.warn`): slam, charge (warning or dash), or barrage while
 * its volley lasts or a shot is in flight; null when none. */
export function bossWarning(b: BossState): PatternKind | null {
  if (b.attack) return b.attack.kind;
  return b.spits.length > 0 ? "barrage" : null;
}
export type BossView = Readonly<{
  warnZones: readonly Readonly<{ x0: number; x1: number; leftSec: number }>[];
  shield: Readonly<{ leftSec: number; absorbFrac: number }> | null;
  action: "walk" | "hold" | "dash" | "stun" | "clash";
}>;
/** Screen info (projection, 2026-12-11 사용자 확인): squad-centre hit ranges clipped to ±edge with seconds to
 * judgment (a dashing charge: seconds to arrival), the active shield, and what the boss is doing. */
export function bossView(b: BossState, def: BossDef, squadZ: number, R: number, edge: number): BossView {
  const clip = (lo: number, hi: number, leftSec: number) => ({ x0: Math.max(-edge, lo), x1: Math.min(edge, hi), leftSec });
  const zones: { x0: number; x1: number; leftSec: number }[] = [];
  const a = b.attack;
  if (a && a.kind !== "barrage") {
    const [lo, hi] = slamZone(a.x0, a.x1, R);
    // seconds to the judging tick: a charge adds its dash at the current squad to the warning left (⑦ P1-3)
    const left = a.kind === "charge" ? (a.stage === "warn" ? a.left : 0) + Math.max(0, b.z - bossReach(def, squadZ, R)) / a.speed : a.left;
    zones.push(clip(lo, hi, left));
  }
  for (const sp of b.spits) { const [lo, hi] = spitRange(sp.x, sp.r, R); zones.push(clip(lo, hi, sp.left)); }
  const action = b.clash ? "clash" : b.stunLeft > 0 ? "stun"
    : a?.kind === "charge" ? (a.stage === "dash" ? "dash" : "hold")
    : def.walkSpeed > 0 && b.z > bossReach(def, squadZ, R) ? "walk" : "hold";
  return { warnZones: zones, shield: b.shieldLeft > 0 ? { leftSec: b.shieldLeft, absorbFrac: b.shieldFrac } : null, action };
}
