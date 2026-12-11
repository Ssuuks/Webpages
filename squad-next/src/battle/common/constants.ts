/** Engine physics rules (DIP-04 §2). NOT balance data: stage/enemy/boss/kit numbers come from the catalog.
 * Ported from squad/assets/core.js @ 750602fb (line numbers per constant). Changing ANY value here is a
 * rules change: bump ENGINE_RULES_VERSION (part of catalogId, DIP-01 §4-8), never a silent edit.
 * tests/battle-common.test.mjs pins the whole table for the current version.
 */
import { DT, TICK_HZ } from "../../contracts/battle.ts";

export { DT, TICK_HZ };
export const ENGINE_RULES_VERSION = 1;

/* lateral movement — core.js L129~140 (ACCEL/VMAX/TURN), step L4060 (DECEL 100 m/s²) */
export const ACCEL = 80;
export const VMAX = 11;
export const DECEL = 100;
export const TURN = ACCEL + 60;
/* squad body — L105~108 */
export const CONTACT_GRACE = 0.12;
export const SQUAD_DEPTH = 0.55;
export const SOLO_HALF = 0.34;
/* fire — L267 dps ∝ n^0.8 */
export const TROOP_EXPONENT = 0.8;
/* boss slam / fair warning — L118~128 */
export const SLAM_EDGE = 0.4;
export const WARN_MIN = 0.7;
export const REACT_FAR = 0.45;
export const SLAM_OTHER = 0.1;
/* spawn wake distance — L91 WAKE */
export const SPAWN_AHEAD = 45;
/* cap for summed frac effects — L5914 */
export const FRAC_CAP = 0.95;
/* later-world hazards (used from V2-08/V3-10; values fixed now so the rules version does not churn) */
export const DRUM_R = 2.5;
export const DRUM_DMG_SEC = 1.5;
export const DRUM_NEAR_FRAC = 0.03;
export const DOOR_GUN_MUL = 0.5;
export const DOOR_PIERCE_MUL = 1;
export const DOOR_BLAST_MUL = 1.5;
export const LUCKY_TRAP_FRAC = 0.3;
export const LUCKY_SMALL_COINS = 10;
export const LUCKY_SMALL_FRAC = 0.1;
export const LUCKY_MID_FRAC = 0.3;
export const LUCKY_BIG_FRAC_GROUP = 0.6;
export const LUCKY_BIG_FRAC_SOLO = 0.4;
export const SPIT_WARN = 1.0;

/* Legacy geometry the ported units need but the DIP-04 §2 table does not list yet
 * (returned to the design lead in PR #261 to be added to the table): */
/** foe contact ellipse half-width = radius × FOE_HX — L698 */
export const FOE_HX = 0.8;
/** squad bullet speed m/s — L84 */
export const BULLET_SPEED = 48;
/** bullet lateral half-width added to a foe radius for hits — L4815 (`f.r + 0.12`) */
export const BULLET_HALF = 0.12;
/** muzzle z = squad z + MUZZLE_FRAC × R — L4673 mkMuzzleZ */
export const MUZZLE_FRAC = 0.4;
/** squad body radius cap (math.radius cap) — L279 R_MAX */
export const RADIUS_CAP = 2.4;
/** window of the "recent losses" ring (heal-recent) — DIP-04 §4 state */
export const RECENT_SEC = 5;
export const RECENT_TICKS = RECENT_SEC * TICK_HZ;

/* boss walk / clash / charge dash — 2026-12-11 사용자 확인 (PR #261), legacy core.js @ 750602fb */
/** boss x drifts toward the squad x at this m/s — L100 BOSS_TRACK */
export const BOSS_TRACK = 0.6;
/** boss x tracking clamp (also clipped to the road edge) — L5765 */
export const BOSS_X_MAX = 2.5;
/** clash distance: reach = squad z + SQUAD_DEPTH·R + BOSS_REACH_FRAC·boss radius — L5766 */
export const BOSS_REACH_FRAC = 0.6;
/** first stomp after the clash starts, then every CLASH_EVERY — L5776, L5792 */
export const CLASH_FIRST = 0.3;
export const CLASH_EVERY = 0.5;
/** stomp loss = ceil(CLASH_FRAC·count) + CLASH_ADD troops — L5794 */
export const CLASH_FRAC = 0.12;
export const CLASH_ADD = 1;
/** charge starts only farther than this from reach; a miss stops CHARGE_NEAR short and stuns — roster.js @ 750602fb L602 */
export const CHARGE_MIN_DIST = 4;
export const CHARGE_NEAR = 0.8;
export const CHARGE_MISS_STUN = 0.4;

/** Comparison slack for accumulated float timers (cooldowns, charge, warnings). */
export const EPS = 1e-9;

export const ENGINE_RULES = Object.freeze({
  TICK_HZ, ACCEL, VMAX, DECEL, TURN,
  CONTACT_GRACE, SQUAD_DEPTH, SOLO_HALF, TROOP_EXPONENT,
  SLAM_EDGE, WARN_MIN, REACT_FAR, SPAWN_AHEAD, SLAM_OTHER, FRAC_CAP,
  DRUM_R, DRUM_DMG_SEC, DRUM_NEAR_FRAC,
  DOOR_GUN_MUL, DOOR_PIERCE_MUL, DOOR_BLAST_MUL,
  LUCKY_TRAP_FRAC, LUCKY_SMALL_COINS, LUCKY_SMALL_FRAC, LUCKY_MID_FRAC,
  LUCKY_BIG_FRAC_GROUP, LUCKY_BIG_FRAC_SOLO, SPIT_WARN,
  FOE_HX, BULLET_SPEED, BULLET_HALF, MUZZLE_FRAC, RADIUS_CAP, RECENT_SEC,
  BOSS_TRACK, BOSS_X_MAX, BOSS_REACH_FRAC, CLASH_FIRST, CLASH_EVERY, CLASH_FRAC, CLASH_ADD,
  CHARGE_MIN_DIST, CHARGE_NEAR, CHARGE_MISS_STUN,
});
