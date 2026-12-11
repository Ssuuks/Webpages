/** U05-boss — boss phases and pattern timers/warnings/judgments (DIP-04 §5, tick step 13).
 * Canonical meaning is DIP-04 §5; legacy bossUpdate (squad/assets/core.js @ 750602fb L5696) walking,
 * clash and king logic are not part of the new runner. Constants: SLAM_EDGE/SLAM_OTHER (L118~124).
 * V0 patterns: slam, charge, summon, shield. `barrage` has no judgment geometry in DIP-04 §5 yet
 * ("charge/barrage 동일" gives no zone width for its `shots`), so it is not implemented: the runner
 * refuses a boss that uses it (returned to the design lead in PR #261).
 * Interpretations (recorded in PR #261; user direction 2026-12-11: keep the legacy feel, fair judgment):
 *  - ONE attack warning (slam/charge) at a time: a pattern whose timer is due waits while another warning
 *    is shown, and never starts on the tick a warning is judged (legacy `busy`, L5820); summon and shield
 *    act on their own timers (legacy summonCd, L5852);
 *  - a warning is judged exactly as shown: its zone and cost are fixed when it starts, and it survives a
 *    phase change (legacy enrage keeps b.slam). Entering a phase restarts that phase's timers at everySec;
 *  - warning time = max(warnSec, slamFairWarn(squad x, vx, R, zone, zone width, edge)) (legacy L5842~5844,
 *    charge L5617), so data can never ask for a dodge faster than the fairness rule allows;
 *  - patterns without warnSec (summon, shield) act on the tick their timer fires;
 *  - slam targets the squad x, or with probability SLAM_OTHER a spot width + SLAM_EDGE·R toward the road
 *    centre (one RNG call per slam warning); charge targets the squad x with the boss body half-width
 *    (hitHalfWidth) as its zone; charge.speed has no judgment meaning in DIP-04 §5 and is unused;
 *  - a strike hits when the squad centre is inside slamZone(zone, R) at judgment time.
 * Pure: the only randomness is ctx.random (the session's battle RNG); inputs are never mutated.
 */
import type { Catalog } from "../../contracts/catalog.ts";
import { DT, EPS, SLAM_EDGE, SLAM_OTHER } from "./constants.ts";
import { slamFairWarn, slamZone } from "./move.ts";

export type BossDef = Catalog["bosses"][number];
type Pattern = BossDef["phases"][number]["patterns"][number];
export type PatternKind = Pattern["kind"];
/** The attack warning being shown: pattern `index` of `phase`, aimed at x, zone [x0, x1], seconds left, cost. */
export type BossWarn = Readonly<{ phase: number; index: number; kind: "slam" | "charge"; left: number; x: number; x0: number; x1: number; cost: number }>;
export type BossState = Readonly<{
  bossId: string; x: number; z: number; hp: number; maxHp: number;
  phase: number; timers: readonly number[]; warn: BossWarn | null;
  shieldLeft: number; shieldFrac: number; crownBroken: boolean;
}>;
export type BossCtx = Readonly<{ squadX: number; vx: number; R: number; edge: number; random: () => number }>;
export type BossEvent =
  | Readonly<{ kind: "phase"; phase: number }>
  | Readonly<{ kind: "warn"; pattern: PatternKind; x: number; x0: number; x1: number; sec: number }>
  | Readonly<{ kind: "strike"; pattern: PatternKind; x0: number; x1: number; hit: boolean; loss: number }>
  | Readonly<{ kind: "summon"; enemyId: string; xs: readonly number[]; z: number }>
  | Readonly<{ kind: "shield"; durationSec: number }>
  | Readonly<{ kind: "crown-break" }>;

export const SUPPORTED_BOSS_PATTERNS: ReadonlySet<PatternKind> = new Set<PatternKind>(["slam", "charge", "summon", "shield"]);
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
    timers: freshTimers(def, 0), warn: null,
    shieldLeft: 0, shieldFrac: 0, crownBroken: false,
  };
}

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
/** One boss tick (DIP-04 §5 update). Call only while the boss is alive (hp > 0). */
export function stepBoss(b: BossState, def: BossDef, ctx: BossCtx): { boss: BossState; events: BossEvent[] } {
  const events: BossEvent[] = [];
  let { phase, shieldLeft, shieldFrac, crownBroken } = b;
  let timers = [...b.timers];
  let warn = b.warn;
  // phase by hp (a warning already shown is kept)
  const want = bossPhaseIndex(def, b.hp, b.maxHp);
  if (want !== phase) { phase = want; timers = freshTimers(def, phase); events.push({ kind: "phase", phase }); }
  // shield duration
  if (shieldLeft > 0) { shieldLeft -= DT; if (shieldLeft <= EPS) { shieldLeft = 0; shieldFrac = 0; } }
  // the shown warning counts down and is judged as shown; while it exists (or on its judgment tick) no new one starts
  const busy = warn !== null;
  let judged = -1;                                 // pattern judged this tick: its timer restarts next tick (legacy slamCd)
  if (warn !== null) {
    const left = warn.left - DT;
    if (left > EPS) warn = { ...warn, left };
    else {
      const [lo, hi] = slamZone(warn.x0, warn.x1, ctx.R);
      const hit = ctx.squadX >= lo && ctx.squadX <= hi;
      events.push({ kind: "strike", pattern: warn.kind, x0: warn.x0, x1: warn.x1, hit, loss: hit ? warn.cost : 0 });
      if (warn.phase === phase) { timers[warn.index] = def.phases[phase]!.patterns[warn.index]!.everySec; judged = warn.index; }
      warn = null;
    }
  }
  // pattern timers of the current phase, in data order
  const patterns = def.phases[phase]!.patterns;
  patterns.forEach((p, i) => {
    if (i === judged || (warn !== null && warn.phase === phase && warn.index === i)) return;   // shown or just judged
    timers[i] = timers[i]! - DT;
    if (timers[i]! > EPS) return;
    if (!SUPPORTED_BOSS_PATTERNS.has(p.kind)) throw new TypeError(`boss pattern ${p.kind} not implemented`);
    switch (p.kind) {
      case "slam": case "charge": {
        if (busy || warn !== null) return;           // due, waits for the shown warning to end (legacy busy)
        let x = ctx.squadX;
        if (p.kind === "slam") {
          // one RNG call per slam warning (fixed call site — determinism rule DIP-04 §4)
          if (ctx.random() < SLAM_OTHER) x = clamp(ctx.squadX + (ctx.squadX > 0 ? -1 : 1) * (p.width + SLAM_EDGE * ctx.R), -ctx.edge, ctx.edge);
        }
        const half = p.kind === "slam" ? p.width / 2 : def.hitHalfWidth;
        const x0 = x - half, x1 = x + half;
        const sec = Math.max(p.warnSec, slamFairWarn(ctx.squadX, ctx.vx, ctx.R, x0, x1, x1 - x0, ctx.edge));
        warn = { phase, index: i, kind: p.kind, left: sec, x, x0, x1, cost: p.cost };
        events.push({ kind: "warn", pattern: p.kind, x, x0, x1, sec });
        break;
      }
      case "summon": {
        timers[i] = p.everySec;
        const xs: number[] = [];
        for (let k = 0; k < p.count; k++) xs.push(-ctx.edge + 2 * ctx.edge * ctx.random());
        events.push({ kind: "summon", enemyId: p.enemyId, xs, z: b.z - def.radius });
        break;
      }
      case "shield":
        timers[i] = p.everySec;
        shieldLeft = p.durationSec; shieldFrac = p.absorbFrac;
        events.push({ kind: "shield", durationSec: p.durationSec });
        break;
      default: throw new TypeError(`boss pattern ${p.kind} not implemented`);
    }
  });
  if (def.crownBreak && !crownBroken && b.hp <= 0.5 * b.maxHp) { crownBroken = true; events.push({ kind: "crown-break" }); }
  return { boss: { ...b, phase, timers, warn, shieldLeft, shieldFrac, crownBroken }, events };
}

/** Squad damage to the boss; an active shield absorbs shieldFrac of it. dealt is capped at remaining hp. */
export function damageBoss(b: BossState, dmg: number): { boss: BossState; dealt: number } {
  if (!(dmg >= 0)) throw new RangeError("damage");
  const dealt = Math.min(Math.max(0, b.hp), dmg * (b.shieldLeft > 0 ? 1 - b.shieldFrac : 1));
  const hp = b.hp - dealt;
  return { boss: { ...b, hp: hp <= 0 ? 0 : hp }, dealt };
}
/** Kind of the attack warning being shown (projection `boss.warn`), or null. */
export function bossWarning(b: BossState): PatternKind | null {
  return b.warn ? b.warn.kind : null;
}
