import { hash } from './hash.js';
import { requireUint32 } from './contracts.js';
// Existing callers pass their own cursor-bearing object; preserve exact mutation and consumption.
export function rand(o) {
  o.rs = (o.rs + 0x6D2B79F5) >>> 0;
  let t = o.rs;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const randomBetween = (o, a, b) => a + (b - a) * rand(o);
export const chance = (o, p) => rand(o) < p;

// New callers allocate one cursor per session AND per independent RNG stream.
export function createRng(seed) { return { rs: requireUint32(seed) }; }
export function keyedRng(...keys) { return createRng(hash(...keys)); }
export function snapshotRng(cursor) { return { rs: requireUint32(cursor?.rs, 'rs') }; }
export function restoreRng(snapshot) { return createRng(requireUint32(snapshot?.rs, 'rs')); }
