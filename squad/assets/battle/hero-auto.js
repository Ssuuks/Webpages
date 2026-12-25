// Player opt-in timing only. The BR owns readiness, actual aim, effects and charge.
// These heuristics consume observations supplied by BA; they do not change any kit or save.
const POLICY = Object.freeze({
  // A gate or an obstacle ahead: the horn is needed before the squad stalls there, not after contact.
  'bhero:mungchi': v => v.cone() || v.engaged(14) || v.bossEngaged() || v.gateAhead(25) || v.propAhead(25),
  'bhero:fox': v => v.cone(),
  // "현재 병력의 8% 이상": the integer threshold is the ceiling (3 of 40 is 7.5%, not enough).
  'bhero:bori': v => v.room > 0 && v.pool >= Math.max(1, Math.ceil(v.n * .08)),
  'bhero:nabi': v => v.aimedTarget(),
  // 방울 keeps the immediate timing (the pre-HERO-AUTO behaviour: fire as soon as the gauge is ready).
  // The 뭉치-type trigger was rejected by the independent review: at L32 average it wiped the squad (132 → 0)
  // because the second fire slipped 2.8 s and the third was lost. The sweep's contextual run must equal immediate.
  'bhero:penguin': () => true,
  'bhero:cat': v => v.hasField ? v.field() : v.facility(),
  'bhero:sprite': v => v.aimedArea(),
  'bhero:newt': v => (v.hasCombatSpecial && v.engaged(20)) || (v.defense && v.facility()),
  // The grant is a share of the troops now: useful after attrition, or before an approaching encounter.
  // A division gate (÷) ahead cuts the squad on arrival: grant before it, not after the loss.
  'bhero:puppy': v => v.room > 0 && (v.n < v.peak || v.engaged(14) || v.divGateAhead(30)),
  'bhero:eutteum': v => v.engaged(20) || v.bossEngaged(),
  // The grant is capped by room, so any usable room is worth taking now. Holding it for a shortfall
  // lowered the star total (340 → 328 over the sample) with no win change and left the gauge full.
  'bhero:click': v => v.room >= Math.max(1, Math.floor(v.reference * .06)),
});

// Immediate press semantics (the pre-HERO-AUTO ON behaviour): the cast is queued as a manual press, so it spends the
// gauge as soon as it is ready even without a target. 방울 keeps it: a target-gated auto cast wiped the squad at L32
// average (independent review of PR #622 at 95d313f0). Only the ids listed here use it.
const IMMEDIATE = new Set(['bhero:penguin']);
/** 표적이 없어도 차는 대로 바로 쓰는 영웅 스킬인지 본다. */
export const isImmediateAuto = id => IMMEDIATE.has(id);

/** 지금 상황에서 이 영웅의 스킬을 자동으로 쓸지 정한다. */
export function shouldAutoActivateHero(id, situation) {
  return Object.hasOwn(POLICY, id) && POLICY[id](situation);
}
