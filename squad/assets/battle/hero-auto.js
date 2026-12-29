// Player opt-in timing only. The BR owns readiness, actual aim, effects and charge.
// These heuristics consume observations supplied by BA; they do not change any kit or save.
const POLICY = Object.freeze({
  // The shock wave must meet somebody: with foes in sight the horn waits until they are within its reach.
  // On an empty road it still blows for a gate or an obstacle ahead, before the squad stalls there.
  'bhero:mungchi': v => v.cone() || (v.defense && v.engaged(14)) || v.bossEngaged() || (!v.engaged(40) && (v.gateAhead(25) || v.propAhead(25))),
  'bhero:fox': v => v.cone(),
  // "현재 병력의 8% 이상": the integer threshold is the ceiling (3 of 40 is 7.5%, not enough).
  'bhero:bori': v => v.room > 0 && v.pool >= Math.max(1, Math.ceil(v.n * .08)),
  'bhero:nabi': v => v.aimedTarget(),
  // Use the barrage's own point admission, not a shorter generic combat-range or crowd heuristic.
  // L32 regression guards timing: wait only when the barrage has no eligible point.
  'bhero:penguin': v => v.aimedPoint(),
  'bhero:cat': v => v.hasField ? v.field() : v.facility(),
  'bhero:sprite': v => v.aimedArea(),
  // The boost has covered his own strikes since 2026-12-21, so a squad without shooting 특수병 uses it too.
  'bhero:newt': v => v.engaged(20) || (v.defense && v.facility()),
  // The grant is a share of the troops now: useful after attrition, or before an approaching encounter.
  // A division gate (÷) ahead cuts the squad on arrival: grant before it, not after the loss.
  'bhero:puppy': v => v.room > 0 && (v.n < v.peak || v.engaged(14) || v.divGateAhead(30)),
  'bhero:eutteum': v => v.engaged(20) || v.bossEngaged(),
  // The grant is capped by room, so any usable room is worth taking now. Holding it for a shortfall
  // lowered the star total (340 → 328 over the sample) with no win change and left the gauge full.
  'bhero:click': v => v.room >= Math.max(1, Math.floor(v.reference * .06)),
});

/** 지금 상황에서 이 영웅의 스킬을 자동으로 쓸지 정한다. */
export function shouldAutoActivateHero(id, situation) {
  return Object.hasOwn(POLICY, id) && POLICY[id](situation);
}
