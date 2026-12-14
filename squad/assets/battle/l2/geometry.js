// CD-E01 L2 geometry. Plane coordinates in meters: x lateral, z forward. Pure functions, no state.
// Body primitives: circle {x,z,r}, AABB {x,z,hx,hz}; coordinates are metres. Attacks inclusive, BR contact strict.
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

/** Body shapes share a single overlap implementation. Strict tangency is a BR contact rule, not an attack rule. */
export const isBox = p => p.hx !== undefined;
const cmp = (a,b,inclusive) => inclusive ? a <= b : a < b;
export function overlaps(a,b,inclusive=true) {
  if (isBox(a) && isBox(b)) return cmp(Math.abs(a.x-b.x),a.hx+b.hx,inclusive) && cmp(Math.abs(a.z-b.z),a.hz+b.hz,inclusive);
  if (!isBox(a) && !isBox(b)) return cmp(Math.hypot(a.x-b.x,a.z-b.z),a.r+b.r,inclusive);
  const box=isBox(a)?a:b, c=isBox(a)?b:a;
  const dx=Math.max(0,Math.abs(c.x-box.x)-box.hx), dz=Math.max(0,Math.abs(c.z-box.z)-box.hz);
  return cmp(dx*dx+dz*dz,c.r*c.r,inclusive);
}
/** Offset list of a runtime body or its immutable public query. A single circle has no list. */
const partsOf = e => e.sh ?? e.shapes ?? e.circles ?? null;
export function anyPart(e,q,test) {
  const parts=partsOf(e);
  if (!parts) return test(q);
  for (const p of parts) if (test({...p,x:q.x+p.x,z:q.z+p.z})) return true;
  return false;
}
export function bodyOverlaps(a,b,inclusive=true) {
  return anyPart(a,a,p=>anyPart(b,b,q=>overlaps(p,q,inclusive)));
}
export function inCircle(ox, oz, R, e) { return overlaps({x:ox,z:oz,r:R},e); }
/** Line = rectangle from o along d with length L and width W; exact circle–rectangle test (CD-E03 §6.12-5, E04):
 *  distance from the circle center to the rectangle <= r (no corner over-reach of the old per-axis inflation). */
export function inLine(ox, oz, dx, dz, L, W, e) {
  if (isBox(e)) {
    // SAT between the existing directional attack rectangle and a body AABB (no rotated body type).
    const x=e.x-ox-dx*L/2,z=e.z-oz-dz*L/2,h=L/2,w=W/2;
    const ax=Math.abs(dx),az=Math.abs(dz);
    return Math.abs(x)<=e.hx+h*ax+w*az && Math.abs(z)<=e.hz+h*az+w*ax &&
      Math.abs(x*dx+z*dz)<=h+e.hx*ax+e.hz*az &&
      Math.abs(x*dz-z*dx)<=w+e.hx*az+e.hz*ax;
  }
  const px = e.x - ox, pz = e.z - oz, u = px * dx + pz * dz, v = Math.abs(px * dz - pz * dx);
  const du = Math.max(0, -u, u - L), dv = Math.max(0, v - W / 2);
  return du * du + dv * dv <= e.r * e.r;
}
/** Cone: within R (+r) and center angle within half of angleDeg. Center inside r always counts. */
export function inCone(ox, oz, dx, dz, R, angleDeg, e) {
  const px = e.x - ox, pz = e.z - oz, dist = Math.hypot(px, pz);
  // Preserve the established center-angle convention for each primitive; range is exact.
  if (isBox(e) ? !inCircle(ox,oz,R,e) : dist > R + e.r) return false;
  if ((isBox(e) ? inCircle(ox,oz,0,e) : dist <= e.r) || angleDeg >= 360) return true;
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

/** Earliest segment entry into a centered AABB, or -1. */
function sweepBox(x0,z0,x1,z1,hx,hz) {
  let lo=0,hi=1;
  for (const [start,d,half] of [[x0,x1-x0,hx],[z0,z1-z0,hz]]) {
    if (d===0) { if (Math.abs(start)>half) return -1; continue; }
    let a=(-half-start)/d,b=(half-start)/d;
    if(a>b)[a,b]=[b,a];
    lo=Math.max(lo,a); hi=Math.min(hi,b);
    if(lo>hi)return -1;
  }
  return lo;
}
/** Relative-motion projectile sweep against one centered primitive. A circle projectile against
 * an AABB uses the exact rounded expansion (two slabs + four corner discs), not a larger box. */
export function sweepPart(x0,z0,x1,z1,p,rr) {
  if(!isBox(p))return sweepCircle(x0,z0,x1,z1,0,0,p.r+rr);
  if(rr===0)return sweepBox(x0,z0,x1,z1,p.hx,p.hz);
  let first=-1;
  const take=t=>{if(t>=0&&(first<0||t<first))first=t;};
  take(sweepBox(x0,z0,x1,z1,p.hx+rr,p.hz));
  take(sweepBox(x0,z0,x1,z1,p.hx,p.hz+rr));
  if(first===0)return 0;
  for(const x of [-p.hx,p.hx])for(const z of [-p.hz,p.hz])take(sweepCircle(x0,z0,x1,z1,x,z,rr));
  return first;
}

// ---------- S1 hit shapes (CD-E03 §6.12): one entity = one center + optional offset sub-circles ----------
/** Common row-of-circles layout for a body with half extents hx (lateral) x hz (depth). Returns offsets
 *  [{x, z, r}] relative to the body center. Ratio long/short <= 1.25 -> one circle of radius = long half.
 *  Else k = 1 + ceil(2(long/short - 1)) (<= kMax) equal circles rho = max(short, 2 long/(k+1)) on one row with
 *  ends exactly at ±long and spacing s <= rho. hz > hx swaps the axis. BC, BS, BP and fixtures share this. */
export function rowCircles(hx, hz, kMax) {
  const swap = hz > hx, L = swap ? hz : hx, S = swap ? hx : hz;
  let k = L / S <= 1.25 ? 1 : 1 + Math.ceil(2 * (L / S - 1));
  if (k > kMax) k = kMax;
  if (k <= 1) return [{ x: 0, z: 0, r: L }];
  const rho = Math.max(S, (2 * L) / (k + 1)), s = (2 * L - 2 * rho) / (k - 1), out = [];
  for (let i = 0; i < k; i++) { const c = -L + rho + i * s; out.push(swap ? { x: 0, z: c, r: rho } : { x: c, z: 0, r: rho }); }
  return out;
}
/** Bounding radius of offset circles: max_i(|c_i| + r_i). */
export function boundRadius(circles) { let r = 0; for (const c of circles) r = Math.max(r, (isBox(c) ? Math.hypot(Math.abs(c.x)+c.hx,Math.abs(c.z)+c.hz) : Math.hypot(c.x,c.z)+c.r)); return r; }
/** Lateral half-width (x) of a body: single circle r, else max_i(|x_i| + r_i). */
export function bodyHalfX(r, circles) { if (!circles) return r; let h = 0; for (const c of circles) h = Math.max(h, Math.abs(c.x) + (isBox(c)?c.hx:c.r)); return h; }
/** Reach = distance from point p to the nearest sub-circle boundary: min_i(|p - c_i| - r_i). Range entry is reach <= range.
 *  Single circle: |p - c| - r (identical to the old dist <= range + r). circles = offsets or null. */
export function reach(px, pz, x, z, r, circles) {
  if (!circles) return Math.hypot(x - px, z - pz) - r;
  let m = Infinity;
  for (const c of circles) {
    if (!isBox(c)) m=Math.min(m,Math.hypot(x+c.x-px,z+c.z-pz)-c.r);
    else {
      const dx=Math.abs(x+c.x-px)-c.hx,dz=Math.abs(z+c.z-pz)-c.hz;
      m=Math.min(m,Math.hypot(Math.max(0,dx),Math.max(0,dz))+Math.min(0,Math.max(dx,dz)));
    }
  }
  return m;
}
/** Near = distance from p to the nearest sub-circle center (sort key). Single circle: center distance. */
export function near(px, pz, x, z, circles) {
  if (!circles) return Math.hypot(x - px, z - pz);
  let m = Infinity;
  for (const c of circles) m = Math.min(m, Math.hypot(x + c.x - px, z + c.z - pz));
  return m;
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
  return {
    clear() { buckets.clear(); big.length = 0; count = 0; },
    /** Insert target i covering the box (swept previous..current position, inflated by radius). */
    insert(i, minX, minZ, maxX, maxZ) {
      count = Math.max(count, i + 1);
      const x0 = cellOf(minX), x1 = cellOf(maxX), z0 = cellOf(minZ), z1 = cellOf(maxZ);
      if (!((x1-x0+1)*(z1-z0+1) <= maxCells)) { big.push(i); return; }
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        const k = key(cx, cz); let b = buckets.get(k);
        if (!b) buckets.set(k, b = []);
        b.push(i);
      }
    },
    query(minX, minZ, maxX, maxZ) {
      out.length = 0; stamp++;
      if (stamp > 0x3fffffff) { stamp = 1; marks.length = 0; }
      const x0 = cellOf(minX), x1 = cellOf(maxX), z0 = cellOf(minZ), z1 = cellOf(maxZ);
      if (!((x1-x0+1)*(z1-z0+1) <= maxCells)) { for (let i = 0; i < count; i++) out.push(i); return out; }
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
