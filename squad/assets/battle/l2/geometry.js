// CD-E01 L2 geometry. Plane coordinates in meters: x lateral, z forward. Pure functions, no state.
// Targets are circles (center, radius r). Every comparison is inclusive.
const DEG = Math.PI / 180;

/** Signed angle (deg) from direction a to direction b, in (-180, 180]. */
export function angleTo(ax, az, bx, bz) { return Math.atan2(ax * bz - az * bx, ax * bx + az * bz) / DEG; }
export function rotate(dx, dz, deg) {
  if (deg === 0) return [dx, dz];
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return [dx * c - dz * s, dx * s + dz * c];
}
export function unit(dx, dz, fx, fz) {
  const l = Math.hypot(dx, dz);
  return l > 0 ? [dx / l, dz / l] : [fx, fz];
}
/** Evenly fanned offsets for `count` simultaneous shots over `spreadDeg` total. */
export function fanAngle(i, count, spreadDeg) { return count === 1 ? 0 : -spreadDeg / 2 + (spreadDeg * i) / (count - 1); }

/** Shape membership for a target circle. o = origin/center, d = unit direction. */
export function inCircle(ox, oz, R, e) { return Math.hypot(e.x - ox, e.z - oz) <= R + e.r; }
/** Line = rectangle from o along d with length L and width W, inflated by target radius. */
export function inLine(ox, oz, dx, dz, L, W, e) {
  const px = e.x - ox, pz = e.z - oz, u = px * dx + pz * dz, v = Math.abs(px * dz - pz * dx);
  return u >= -e.r && u <= L + e.r && v <= W / 2 + e.r;
}
/** Cone: within R (+r) and center angle within half of angleDeg. Center inside r always counts. */
export function inCone(ox, oz, dx, dz, R, angleDeg, e) {
  const px = e.x - ox, pz = e.z - oz, dist = Math.hypot(px, pz);
  if (dist > R + e.r) return false;
  if (dist <= e.r || angleDeg >= 360) return true;
  const cos = (px * dx + pz * dz) / dist;
  return cos >= Math.cos((angleDeg / 2) * DEG) - 1e-12;
}
/** Swept segment p0→p1 vs circle (center c, radius R). Earliest entry fraction in [0,1] or -1. */
export function sweepCircle(x0, z0, x1, z1, cx, cz, R) {
  const dx = x1 - x0, dz = z1 - z0, fx = x0 - cx, fz = z0 - cz;
  const c = fx * fx + fz * fz - R * R;
  if (c <= 0) return 0;
  const a = dx * dx + dz * dz;
  if (a === 0) return -1;
  const b = 2 * (fx * dx + fz * dz);
  const disc = b * b - 4 * a * c;
  if (disc < 0) return -1;
  const s = (-b - Math.sqrt(disc)) / (2 * a);
  return s >= 0 && s <= 1 ? s : -1;
}

/** Uniform bucket grid over target circles; rebuilt by the engine when positions change.
 * Query returns candidate indices (deduplicated, unsorted). Callers sort by their own rule.
 * Work is bounded (E02-R01): a box spanning more than `maxCells` cells is never walked cell by cell —
 * such entries go to an always-returned list, and such queries return every inserted index. */
export function createGrid(cell = 4, maxCells = 256) {
  const buckets = new Map(), marks = [], out = [], big = [];
  let stamp = 0, count = 0;
  const key = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);
  const cellOf = v => Math.floor(v / cell);
  const span = (minX, minZ, maxX, maxZ) => (cellOf(maxX) - cellOf(minX) + 1) * (cellOf(maxZ) - cellOf(minZ) + 1);
  return {
    clear() { buckets.clear(); big.length = 0; count = 0; },
    /** Insert target i covering the box (swept previous..current position, inflated by radius). */
    insert(i, minX, minZ, maxX, maxZ) {
      count = Math.max(count, i + 1);
      if (!(span(minX, minZ, maxX, maxZ) <= maxCells)) { big.push(i); return; }
      const x0 = cellOf(minX), x1 = cellOf(maxX), z0 = cellOf(minZ), z1 = cellOf(maxZ);
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        const k = key(cx, cz); let b = buckets.get(k);
        if (!b) buckets.set(k, b = []);
        b.push(i);
      }
    },
    query(minX, minZ, maxX, maxZ) {
      out.length = 0; stamp++;
      if (stamp > 0x3fffffff) { stamp = 1; marks.length = 0; }
      if (!(span(minX, minZ, maxX, maxZ) <= maxCells)) { for (let i = 0; i < count; i++) out.push(i); return out; }
      const x0 = cellOf(minX), x1 = cellOf(maxX), z0 = cellOf(minZ), z1 = cellOf(maxZ);
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        const b = buckets.get(key(cx, cz));
        if (!b) continue;
        for (const i of b) if (marks[i] !== stamp) { marks[i] = stamp; out.push(i); }
      }
      for (const i of big) if (marks[i] !== stamp) { marks[i] = stamp; out.push(i); }
      return out;
    },
  };
}
