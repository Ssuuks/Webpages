// CD-E04 closed target policies for domain-targeted (grade B) sources: BA sources and BD facilities share this one
// implementation (CD-E03 §6.9). Range entry and ordering use the L2 reach/near distance (§6.12-6). Pure, read-only.
import { reach, near } from './l2/geometry.js';
import { EDGE } from './geometry.js';

/** Neighbour radius of the `densest` policy (CD-E05-A, provisional): centres within it count toward a candidate. */
export const DENSE_R = 2.5;
/** candidates: L2 entity query views (alive hittable hostile bodies). Returns the chosen entity or null.
 *  nearest: [near, id]; frontmost: [z toward the source facing (smallest |dz| ahead), id]; highestHp: [-hp, near, id];
 *  densest: [-(hostile centres within DENSE_R of the candidate, all candidates counted), near, id]. */
/** Target selection priority is read from the registry/catalog; L2 independently owns the static hit-filter metadata snapshot. */
const UNCLASSIFIED = Object.freeze({ tier: 0, targetPriority: 0, tags: Object.freeze([]) });
/** 표적을 고를 때 쓰는 적의 등급 · 우선순위 · 태그. */
export function targetMetadata(ctx, id) {
  const r = ctx.st.registry[id];
  if (!r || !['foe','boss','prop'].includes(r.kind)) return UNCLASSIFIED;
  const d = ctx.def(r.def);
  return { tier: d.tier ?? 0, targetPriority: d.targetPriority ?? 0, tags: d.tags ?? UNCLASSIFIED.tags };
}
const before = (a, b) => {
  for (let i = 0; i < a.length; i++) { if (a[i] !== b[i]) return a[i] < b[i]; }
  return false;
};
/** highestTier: tier -> priority -> distance -> id. valueTarget: explicit priority -> distance -> id.
 *  Metadata is resolved only for these opt-in policies; old targeting behaviour is unchanged. */
/** Match the actual L2 activation contract: point aims use the exact centre,
 *  entity aims keep body reach. Self/forward availability keeps existing reach. */
export function inTargetRange(origin, e, range, mode = 'target') {
  if (mode === 'point') return Math.hypot(e.x - origin.x, e.z - origin.z) <= range;
  return reach(origin.x, origin.z, e.x, e.z, e.r, e.circles) <= range;
}
/** A fixed area lands after a warning. An ability that opts in (`targeting.lead`) is aimed where each target will be in
 *  the middle of the strike, not where it stands now. A target that will have walked past the squad by then is left out.
 *  Other abilities get the pool back untouched. */
export function leadPool(ctx, ability, pool) {
  if (!ability.targeting.lead) return pool;
  const d = ability.delivery, time = d.delay.value + (d.pulses - 1) * d.interval.value / 2, front = ctx.st.squad.z;
  return pool.map(e => {
    const v = ctx.l2.motion(e.id);
    return { ...e, x: Math.max(-EDGE, Math.min(EDGE, e.x + v.vx * time)), z: e.z + v.vz * time };
  }).filter(e => e.z > front);
}
/** 사거리 안의 적 가운데 정책(가까운 적 · 밀집 등)에 맞는 하나를 고른다. */
export function pickTarget(origin, candidates, range, policy, metadata = () => UNCLASSIFIED, mode = 'target') {
  let best = null, key = null;
  for (const e of candidates) {
    if (!inTargetRange(origin, e, range, mode)) continue;
    const d = near(origin.x, origin.z, e.x, e.z, e.circles);
    const dense = () => -candidates.reduce((n, o) => n + ((o.x - e.x) ** 2 + (o.z - e.z) ** 2 <= DENSE_R * DENSE_R ? 1 : 0), 0);
    const m = policy === 'highestTier' || policy === 'valueTarget' ? metadata(e.id) : null;
    const k = policy === 'highestTier' ? [-m.tier, -m.targetPriority, d, e.id] : policy === 'valueTarget' ? [-m.targetPriority, d, e.id] : policy === 'highestHp' ? [-(e.hp ?? 0), d, e.id] : policy === 'frontmost' ? [Math.abs(e.z - origin.z), d, e.id] : policy === 'densest' ? [dense(), d, e.id] : [d, e.id, 0];
    if (!best || before(k, key)) { best = e; key = k; }
  }
  return best;
}
