// Player opt-in timing only. The BR owns readiness, actual aim, effects and charge.
// These heuristics consume observations supplied by BA; they do not change any kit or save.
const POLICY = Object.freeze({
  // A gate or an obstacle ahead: the horn is needed before the squad stalls there, not after contact.
  'bhero:mungchi': v => v.cone() || v.engaged(14) || v.bossEngaged() || v.gateAhead(25) || v.propAhead(25),
  'bhero:fox': v => v.cone(),
  // "현재 병력의 8% 이상": the integer threshold is the ceiling (3 of 40 is 7.5%, not enough).
  'bhero:bori': v => v.room > 0 && v.pool >= Math.max(1, Math.ceil(v.n * .08)),
  'bhero:nabi': v => v.aimedTarget(),
  // 방울 uses the 뭉치 trigger type (CD-HR2 2026-12-21): contact, a boss in the firing line, or a gate/prop ahead.
  // A single distant target no longer fires it (the former aimedPoint trigger). Balance is checked by the sweep.
  'bhero:penguin': v => v.engaged(14) || v.bossEngaged() || v.gateAhead(25) || v.propAhead(25),
  'bhero:cat': v => v.hasField ? v.field() : v.facility(),
  'bhero:sprite': v => v.aimedArea(),
  'bhero:newt': v => (v.hasCombatSpecial && v.engaged(20)) || (v.defense && v.facility()),
  // A fixed grant is useful after attrition, or before an approaching encounter.
  // A division gate (÷) ahead cuts the squad on arrival: grant before it, not after the loss.
  'bhero:puppy': v => v.room > 0 && (v.n < v.peak || v.engaged(14) || v.divGateAhead(30)),
  'bhero:eutteum': v => v.engaged(20) || v.bossEngaged(),
  // The grant is capped by room, so any usable room is worth taking now. Holding it for a shortfall
  // lowered the star total (340 → 328 over the sample) with no win change and left the gauge full.
  'bhero:click': v => v.room >= Math.max(1, Math.floor(v.reference * .06)),
});

export function shouldAutoActivateHero(id, situation) {
  return Object.hasOwn(POLICY, id) && POLICY[id](situation);
}
