/** U05-boss — boss phases and pattern timers/warnings/judgments (DIP-04 §5, tick step 13).
 * Canonical meaning is DIP-04 §5; legacy bossUpdate (squad/assets/core.js @ 750602fb L5696) walking,
 * clash and king logic are not part of the new runner. Constants: SLAM_EDGE/SLAM_OTHER (L118~124).
 * V0 patterns: slam, charge, summon, shield. `barrage` has no judgment geometry in DIP-04 §5 yet
 * ("charge/barrage 동일" gives no zone width for its `shots`), so it is not implemented: the runner
 * refuses a boss that uses it (returned to the design lead in PR #261).
 * Interpretations (recorded in PR #261):
 *  - each phase owns its timers/warnings; entering a phase restarts its timers at everySec and drops
 *    warnings of the previous phase (no judgment for them);
 *  - patterns without warnSec (summon, shield) act on the tick their timer fires;
 *  - slam targets the squad x, or with probability SLAM_OTHER a spot width + SLAM_EDGE·R toward the road
 *    centre (one RNG call per slam warning); charge targets the squad x with the boss body half-width
 *    (hitHalfWidth) as its zone; charge.speed has no judgment meaning in DIP-04 §5 and is unused;
 *  - a strike hits when the squad centre is inside slamZone(zone, R) at judgment time.
 * Pure: the only randomness is ctx.random (the session's battle RNG); inputs are never mutated.
 */
import type { Catalog } from "../../contracts/catalog.ts";
import { DT, EPS, SLAM_EDGE, SLAM_OTHER } from "./constants.ts";
import { slamZone } from "./move.ts";

export type BossDef = Catalog["bosses"][number];
type Pattern = BossDef["phases"][number]["patterns"][number];
export type PatternKind = Pattern["kind"];
export type BossWarn = Readonly<{ left: number; x: number }>;
export type BossState = Readonly<{
  bossId: string; x: number; z: number; hp: number; maxHp: number;
  phase: number; timers: readonly number[]; warns: readonly (BossWarn | null)[];
  shieldLeft: number; shieldFrac: number; crownBroken: boolean;
}>;
export type BossCtx = Readonly<{ squadX: number; R: number; edge: number; random: () => number }>;
export type BossEvent =
  | Readonly<{ kind: "phase"; phase: number }>
  | Readonly<{ kind: "warn"; pattern: PatternKind; x: number }>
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
    timers: freshTimers(def, 0), warns: def.phases[0]!.patterns.map(() => null),
    shieldLeft: 0, shieldFrac: 0, crownBroken: false,
  };
}

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const warnSecOf = (p: Pattern): number => ("warnSec" in p ? p.warnSec : 0);

/** One boss tick (DIP-04 §5 update). Call only while the boss is alive (hp > 0). */
export function stepBoss(b: BossState, def: BossDef, ctx: BossCtx): { boss: BossState; events: BossEvent[] } {
  const events: BossEvent[] = [];
  let { phase, shieldLeft, shieldFrac, crownBroken } = b;
  let timers = [...b.timers], warns = [...b.warns];
  // phase by hp
  const want = bossPhaseIndex(def, b.hp, b.maxHp);
  if (want !== phase) {
    phase = want; timers = freshTimers(def, phase); warns = def.phases[phase]!.patterns.map(() => null);
    events.push({ kind: "phase", phase });
  }
  // shield duration
  if (shieldLeft > 0) { shieldLeft -= DT; if (shieldLeft <= EPS) { shieldLeft = 0; shieldFrac = 0; } }
  // patterns in data order
  const patterns = def.phases[phase]!.patterns;
  patterns.forEach((p, i) => {
    timers[i] = timers[i]! - DT;
    let w = warns[i]!;
    if (w === null) {
      if (timers[i]! > EPS) return;
      if (!SUPPORTED_BOSS_PATTERNS.has(p.kind)) throw new TypeError(`boss pattern ${p.kind} not implemented`);
      let x = ctx.squadX;
      if (p.kind === "slam") {
        // one RNG call per slam warning (fixed call site — determinism rule DIP-04 §4)
        if (ctx.random() < SLAM_OTHER) x = clamp(ctx.squadX + (ctx.squadX > 0 ? -1 : 1) * (p.width + SLAM_EDGE * ctx.R), -ctx.edge, ctx.edge);
      }
      w = { left: warnSecOf(p), x };
      if (p.kind === "slam" || p.kind === "charge") events.push({ kind: "warn", pattern: p.kind, x });
    } else {
      w = { ...w, left: w.left - DT };
    }
    if (w.left > EPS) { warns[i] = w; return; }
    // judgment
    warns[i] = null; timers[i] = p.everySec;
    switch (p.kind) {
      case "slam": case "charge": {
        const half = p.kind === "slam" ? p.width / 2 : def.hitHalfWidth;
        const x0 = w.x - half, x1 = w.x + half;
        const [lo, hi] = slamZone(x0, x1, ctx.R);
        const hit = ctx.squadX >= lo && ctx.squadX <= hi;
        events.push({ kind: "strike", pattern: p.kind, x0, x1, hit, loss: hit ? p.cost : 0 });
        break;
      }
      case "summon": {
        const xs: number[] = [];
        for (let k = 0; k < p.count; k++) xs.push(-ctx.edge + 2 * ctx.edge * ctx.random());
        events.push({ kind: "summon", enemyId: p.enemyId, xs, z: b.z - def.radius });
        break;
      }
      case "shield":
        shieldLeft = p.durationSec; shieldFrac = p.absorbFrac;
        events.push({ kind: "shield", durationSec: p.durationSec });
        break;
      default: throw new TypeError(`boss pattern ${p.kind} not implemented`);
    }
  });
  if (def.crownBreak && !crownBroken && b.hp <= 0.5 * b.maxHp) { crownBroken = true; events.push({ kind: "crown-break" }); }
  return { boss: { ...b, phase, timers, warns, shieldLeft, shieldFrac, crownBroken }, events };
}

/** Squad damage to the boss; an active shield absorbs shieldFrac of it. dealt is capped at remaining hp. */
export function damageBoss(b: BossState, dmg: number): { boss: BossState; dealt: number } {
  if (!(dmg >= 0)) throw new RangeError("damage");
  const dealt = Math.min(Math.max(0, b.hp), dmg * (b.shieldLeft > 0 ? 1 - b.shieldFrac : 1));
  const hp = b.hp - dealt;
  return { boss: { ...b, hp: hp <= 0 ? 0 : hp }, dealt };
}
/** Kind of the first pattern currently warning (projection `boss.warn`), or null. */
export function bossWarning(b: BossState, def: BossDef): PatternKind | null {
  const patterns = def.phases[b.phase]!.patterns;
  for (let i = 0; i < patterns.length; i++) if (b.warns[i]) return patterns[i]!.kind;
  return null;
}
