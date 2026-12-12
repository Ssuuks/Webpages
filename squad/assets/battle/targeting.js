// CD-E04 closed target policies for domain-targeted (grade B) sources: BA sources and BD facilities share this one
// implementation (CD-E03 §6.9). Range entry and ordering use the L2 reach/near distance (§6.12-6). Pure, read-only.
import { reach, near } from './l2/geometry.js';

/** candidates: L2 entity query views (alive hittable hostile bodies). Returns the chosen entity or null.
 *  nearest: [near, id]; frontmost: [z toward the source facing (smallest |dz| ahead), id]; highestHp: [-hp, near, id]. */
export function pickTarget(origin, candidates, range, policy) {
  let best = null, key = null;
  for (const e of candidates) {
    if (reach(origin.x, origin.z, e.x, e.z, e.r, e.circles) > range) continue;
    const d = near(origin.x, origin.z, e.x, e.z, e.circles);
    const k = policy === 'highestHp' ? [-(e.hp ?? 0), d, e.id] : policy === 'frontmost' ? [Math.abs(e.z - origin.z), d, e.id] : [d, e.id, 0];
    if (!best || k[0] < key[0] || (k[0] === key[0] && (k[1] < key[1] || (k[1] === key[1] && k[2] < key[2])))) { best = e; key = k; }
  }
  return best;
}
