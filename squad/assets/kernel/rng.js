// 씨앗이 같으면 늘 같은 차례가 나오는 난수.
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
/** a와 b 사이의 난수. */
export const randomBetween = (o, a, b) => a + (b - a) * rand(o);
/** 확률 p로 참이 되는 난수 판정. */
export const chance = (o, p) => rand(o) < p;

// New callers allocate one cursor per session AND per independent RNG stream.
export function createRng(seed) { return { rs: requireUint32(seed) }; }
/** 열쇠 값들로 늘 같은 차례가 나오는 난수를 만든다. */
export function keyedRng(...keys) { return createRng(hash(...keys)); }
/** 난수의 현재 위치를 저장용으로 뽑는다. */
export function snapshotRng(cursor) { return { rs: requireUint32(cursor?.rs, 'rs') }; }
/** 저장한 위치에서 난수를 이어 간다. */
export function restoreRng(snapshot) { return createRng(requireUint32(snapshot?.rs, 'rs')); }
