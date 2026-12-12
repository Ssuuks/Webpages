// CD-E05-B/C comparison harness (manual, not part of unit.mjs/CI): node squad/tests/ar-cd-e05bc/compare.mjs
// Test-only numbers, not product content and not balance. Three representative records:
//  G-5  old "total firepower split" (legacy 6·N^0.8 per volley divided by volleySize(N)) against the E04/E05 body
//       (shot count from the old volleySize table, per-shot attack a nondecreasing envelope of the old split). Analytic
//       per-shot / per-volley numbers for both, plus one engine probe per N (damage the new body actually delivers
//       to a fixed dummy over 3 s, divided by the analytic new volley rate).
//  FT   fair telegraph table: each representative boss/hazard shape -> dodge distance -> required warning
//       (fairWarn at the 1/3-road lane width) against the warning the fixture gives, and the legacy slam fair-warning
//       range (slamFairWarn at R 0.53..1.4) against the legacy slamWarn 0.85..1.25.
//  TR   trend: the E04 run-segment comparison (node squad/tests/ar-cd-e04/compare.mjs) is reused unchanged for the
//       legacy-vs-new troop/kill trend; this file does not duplicate it.
import { createBattle } from '../../assets/battle/runtime.js';
import { dodgeDistance, LANE_W, shotAttackOf } from '../../assets/battle/content.js';
import { fairWarn, slamFairWarn, radiusWithCap, ROAD } from '../../assets/battle/geometry.js';
import { ability } from '../ar-cd-e01/fixtures.mjs';
import { SHOT_TABLE, volleySize } from '../ar-cd-e04/content.mjs';
import { contentOf, configOf, BC_BATTLE } from './content.mjs';

const S = v => ({ value: v, unit: 'Sec' }), M = v => ({ value: v, unit: 'M' }), MPS = v => ({ value: v, unit: 'MPerSec' });
const b = (namespace, key, data) => ({ namespace, id: namespace + ':' + key, source: 'tests/ar-cd-e05bc/compare.mjs', data });
const PERIOD = 0.3;

// ---------------- G-5 ----------------
const oldPerShot = n => 6 * Math.pow(n, 0.8) / (10 * volleySize(n));
const pts = [1, 3, 8, 15, 24, 35, 48, 63, 80, 99, 200, 400];
let hi = 0;
const curve = pts.map(n => ({ n, value: +(hi = Math.max(hi, oldPerShot(n))).toFixed(4) }));
const weapon = { shotTable: SHOT_TABLE, shotAttack: curve };
const shotsOf = n => { let s = SHOT_TABLE[0].shots; for (const t of SHOT_TABLE) if (n >= t.from) s = t.shots; return s; };
const C = await contentOf({
  l2: [ability('g5-rifle', { attackType: 'rifle', period: S(PERIOD), range: M(30), volley: { count: 1, spreadDeg: 0, lane: { from: 'body', pad: 0, jitter: 0 } },
    delivery: { kind: 'projectile', speed: MPS(60), radius: M(0.1), maxDistance: M(30), pierce: { maxTargets: 1, retain: 1 } }, effects: ['l2effect:direct'] })],
  battle: [
    b('bweapon', 'g5', { template: 'l2ability:g5-rifle', role: 'gun', shotTable: SHOT_TABLE, shotAttack: curve }),
    b('bsquad', 'g5', { start: 1, nMax: 400, weapon: 'bweapon:g5', label: 'g5', death: { minLoss: 3, frac: 0.2, chance: 1 }, escortMin: 0 }),
    b('bfoe', 'dummy', { label: 'dummy', defense: 'building', hp: 1e9, r: 3, speed: 0, attack: 1, contact: { ability: 'l2ability:rt-bite', reach: 0.1 } }),
  ],
});
function probe(n) {
  const bt = createBattle({ config: configOf({ squad: 'bsquad:g5', stage: { foes: [{ z: 10, x: 0, def: 'bfoe:dummy' }] } }), content: C });
  if (n > 1) bt.command({ kind: 'grantTroops', n: n - 1 });
  const id = bt.state().foes.active[0]?.l2, T = 3;
  for (let i = 0; i < 60; i++) bt.step();
  const id2 = id ?? bt.state().foes.active[0].l2, h0 = bt.l2view().entity(id2).hp;
  for (let i = 0; i < T * 60; i++) bt.step();
  return (h0 - bt.l2view().entity(id2).hp) / T;
}
const g5 = [1, 3, 4, 8, 9, 15, 16, 24, 25, 35, 36, 48, 49, 63, 64, 80, 81, 99, 100, 200].map(n => {
  const o = oldPerShot(n), nw = shotAttackOf(weapon, n), shots = shotsOf(n), dps = probe(n);
  return { n, volleyOld: volleySize(n), shotsNew: shots, perShotOld: +o.toFixed(4), perShotNew: +nw.toFixed(4), volleyTotalOld: +(o * volleySize(n)).toFixed(3),
    volleyTotalNew: +(nw * shots).toFixed(3), ratio: +((nw * shots) / (o * volleySize(n))).toFixed(3), engineDps: +dps.toFixed(3), engineVsAnalytic: +(dps / (nw * shots / PERIOD)).toFixed(3) };
});
let mono = true;
for (let i = 1; i < g5.length; i++) if (g5[i].perShotNew < g5[i - 1].perShotNew - 1e-12) mono = false;
const oldDrops = g5.filter((r, i) => i && r.perShotOld < g5[i - 1].perShotOld - 1e-12).map(r => r.n);
console.log(JSON.stringify({ section: 'G-5', period: PERIOD, perShotNewNondecreasing: mono, oldPerShotDropsAt: oldDrops, maxRatio: Math.max(...g5.map(r => r.ratio)), minRatio: Math.min(...g5.map(r => r.ratio)), rows: g5 }));

// ---------------- FT ----------------
const L2 = C.l2, BB = Object.fromEntries(BC_BATTLE.map(d => [d.id, d.data]));
const ft = [];
for (const [id, d] of Object.entries(BB)) {
  if (d.patterns) for (const p of d.patterns) {
    if (p.kind === 'summon') continue;
    const a = L2.require('l2ability', d.slots.find(s => s.role === p.role).ability).data;
    const delay = a.delivery.kind === 'area' ? a.delivery.delay.value : 0, dd = dodgeDistance(a.shape), need = fairWarn(dd, LANE_W);
    ft.push({ source: id, pattern: p.role, shape: a.shape.kind, dodge: +dd.toFixed(3), required: +need.toFixed(3), given: +(p.warn + delay).toFixed(3), fair: p.warn + delay + 1e-9 >= need });
  }
  if (d.trigger) {
    const a = L2.require('l2ability', d.trigger.ability).data, dd = dodgeDistance(a.shape), need = fairWarn(dd, LANE_W);
    ft.push({ source: id, pattern: 'trigger', shape: a.shape.kind, dodge: +dd.toFixed(3), required: +need.toFixed(3), given: d.trigger.warn, fair: d.trigger.warn + 1e-9 >= need });
  }
}
// Legacy slam: a one-lane slam (x0..x1 = lane third), squad at the lane centre, at rest, R from 0.53 to the 1.4 cap.
const lane = { x0: -LANE_W / 2, x1: LANE_W / 2 };
const legacy = [1, 10, 35, 100].map(n => { const R = radiusWithCap(n, 1.4); return { n, R: +R.toFixed(3), slamFairWarn: +slamFairWarn(0, 0, R, lane.x0, lane.x1, LANE_W).toFixed(3) }; });
console.log(JSON.stringify({ section: 'FT', laneW: +LANE_W.toFixed(3), road: ROAD, allFixtureFair: ft.every(r => r.fair), rows: ft, legacySlam: { slamWarnRange: [0.85, 1.25], centreLane: legacy } }));
console.log(JSON.stringify({ section: 'TR', note: 'run node squad/tests/ar-cd-e04/compare.mjs for the legacy-vs-new run-segment trend (unchanged harness)' }));
