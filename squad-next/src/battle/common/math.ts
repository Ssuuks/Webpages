/** Selective port: squad/assets/core.js at 750602fb368266199fee85a6b9f1f95bf94d0d76, L255–315.
 * RNG recurrence, radius/volley, gate arithmetic and contact cost.
 * Explicit cap/input contracts replace the legacy mutable global and unknown-op division fallback.
 */
export type RngState = { rs: number };
export function createRng(seed: number): RngState {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError("uint32 seed");
  return { rs: seed };
}
export function nextRandom(o: RngState): number {
  o.rs = (o.rs + 0x6D2B79F5) >>> 0;
  let t = o.rs;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function count(n: number): void {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError("nonnegative safe integer");
}
export function radius(n: number, cap: number): number {
  count(n);
  if (!Number.isFinite(cap) || cap <= 0) throw new RangeError("positive radius cap");
  return Math.min(cap, 0.35 + 0.18 * Math.sqrt(Math.max(1, n)));
}
export function volleySize(n: number): number {
  count(n);
  return Math.min(12, 2 + Math.floor(Math.sqrt(Math.max(1, n))));
}
export type Gate = Readonly<{ kind: "add" | "mul" | "div"; value: number }>;
export function applyGate(n: number, gate: Gate, cap: number): number {
  count(n); count(cap);
  if (!Number.isSafeInteger(gate.value)) throw new RangeError("integer gate");
  if (n === 0) return 0; // terminal squad, no resurrection by a later gate
  let result: number;
  switch (gate.kind) {
    case "add": result = n + gate.value; break;
    case "mul":
      if (gate.value <= 0) throw new RangeError("positive multiplier");
      result = n * gate.value; break;
    case "div":
      if (gate.value <= 0) throw new RangeError("positive divisor");
      result = Math.ceil(n / gate.value); break;
    default: throw new TypeError("unknown gate");
  }
  return Math.max(0, Math.min(cap, result));
}
export function contactCost(hp: number, soldierHp: number): number {
  if (!Number.isFinite(hp) || hp < 0 || !Number.isFinite(soldierHp) || soldierHp <= 0) {
    throw new RangeError("invalid hp");
  }
  return Math.max(1, Math.ceil(hp / soldierHp));
}
