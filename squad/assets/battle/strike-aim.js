// Where a boss may aim so that its strike can still be left inside the road (§6.10 fairness, measured on the real shape).
// A catalog check on the shape's width alone misses slanted lines: from the side a band covers far more of the road at
// the squad's row, and its corners reach the front and rear rows of the formation. Pure geometry, no RNG, no state.
import {EDGE, fairWarn, moveTime} from './geometry.js';
import {LANE_W, SQUAD_R_CAP} from './content.js';
import {shapeOf} from './squad.js';

const cap = shapeOf(SQUAD_R_CAP), BODY = cap.circles ?? [{x: 0, z: 0, r: cap.r}];
const STEP = 0.1, CLEAR = 0.1, MARGIN = 0.15, ROOM = 0.15, FLAT = 0.2;
/** Squad-centre positions [from, to] a judged shape hits at row `z` (full formation); null = none. A line counts as
 *  endless; one that runs almost sideways covers the whole road. */
export function strikeSpan(shape, t, z) {
  let from = Infinity, to = -Infinity;
  for (const c of BODY) {
    const pz = z + c.z;
    if (shape.kind === 'circle') {
      const reach = shape.radius.value + c.r, dz = pz - t.z;
      if (Math.abs(dz) >= reach) continue;
      const half = Math.sqrt(reach * reach - dz * dz);
      from = Math.min(from, t.x - c.x - half); to = Math.max(to, t.x - c.x + half);
    } else {
      if (Math.abs(t.dz) < FLAT) return [-Infinity, Infinity];
      const mid = t.ox - c.x + (pz - t.oz) * t.dx / t.dz, half = (shape.width.value / 2 + c.r) / Math.abs(t.dz);
      from = Math.min(from, mid - half); to = Math.max(to, mid + half);
    }
  }
  return from < to ? [from, to] : null;
}
/** Can a squad standing at `x` leave every strike? strikes: {span, left}. The new strike (`own`) gets the full warning
 *  rule with reaction time; for older ones the squad is already moving. A band between the squad and its way out is
 *  crossed before it strikes or after; ground that keeps burning (`stays`) only before. */
function leavable(x, strikes, own) {
  const inside = (q, s) => q >= s.span[0] && q <= s.span[1];
  const spots = [x, ...strikes.flatMap(s => [s.span[0] - MARGIN, s.span[1] + MARGIN])].filter(q => q === x || Math.abs(q) <= EDGE - ROOM); // a hair's width at the road edge is no way out
  return spots.some(q => {
    const need = own ? fairWarn(Math.abs(q - x), LANE_W) : moveTime(q - x);
    return strikes.every(s => (q < s.span[0] - CLEAR || q > s.span[1] + CLEAR) && (inside(x, s) ? s.stays || (s === own ? need : moveTime(q - x)) <= s.left + 1e-9
      : (x < s.span[0]) === (q < s.span[0]) || need <= s.left + 1e-9 || (!s.stays && need <= (own?.left ?? 0) - s.left + 1e-9)));
  });
}
/** Aim point nearest to the squad whose strike it can still leave, or null: the boss waits. The strike always covers the
 *  squad's own spot. The aim moves aside only for the shape itself; when the warnings already on the road close the last
 *  way out, the boss holds its strike instead. `pending`: {shape, t, left, stays}; a warning the squad can no longer
 *  leave by itself is its own mistake and does not hold the boss back. */
export function aimStrike({shape, from, squad, left, pending = []}) {
  if (shape.kind !== 'line' && shape.kind !== 'circle') return {x: squad.x, z: squad.z};
  for (let i = 0; i <= 2 * Math.ceil(2 * EDGE / STEP); i++) {
    const x = squad.x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * STEP, dx = x - from.x, dz = squad.z - from.z, l = Math.hypot(dx, dz) || 1;
    if (Math.abs(x) > EDGE + 1e-9) continue;
    const span = strikeSpan(shape, {x, z: squad.z, ox: from.x, oz: from.z, dx: dx / l, dz: dz / l}, squad.z);
    if (!span || squad.x < span[0] || squad.x > span[1]) continue;
    const own = {span, left};
    if (!leavable(squad.x, [own], own)) continue;
    const old = pending.map(p => ({span: strikeSpan(p.shape, p.t, squad.z), left: p.left, stays: !!p.stays})).filter(p => p.span && leavable(squad.x, [p]));
    return old.length && leavable(squad.x, old) && !leavable(squad.x, [...old, own], own) ? null : {x, z: squad.z};
  }
  return null;
}
