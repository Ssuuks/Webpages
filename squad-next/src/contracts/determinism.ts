/** SV02/Q01 determinism primitives. Single definition for every module.
 * - Battle RNG: mulberry32 in battle/common/math.ts (createRng/nextRandom), seeded by deriveSeed.
 * - Economy/content decisions: keyed hash rolls (unitRoll). No stored RNG cursor, so a retried
 *   command recomputes the same value and a UI retry can never re-roll a committed outcome.
 * - saveSeed: the only entropy, drawn once at new game (platform Entropy port).
 * - Visual/audio noise (particles, shake, pitch) never uses these functions: render owns Math.random.
 *   Display-only choices that must stay stable across re-renders (plaza line, reaction toast) may use
 *   unitRoll with their own purpose key ("pline", "react"): it has no cursor, so it cannot perturb game rolls.
 */
export type HashPart = string | number;

const SEP = 0x1f;

/** UTF-8 bytes without platform TextEncoder (contracts compile against ES2022 lib only).
 * Lone surrogates are encoded as U+FFFD, matching TextEncoder. */
export function utf8Bytes(s: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      const d = s.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; }
      else c = 0xfffd;
    } else if (c >= 0xd800 && c <= 0xdfff) c = 0xfffd;
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return out;
}

function partBytes(p: HashPart): number[] {
  if (typeof p === "number") {
    if (!Number.isSafeInteger(p)) throw new RangeError("hash part: safe integer required");
    return utf8Bytes("n:" + p.toString(10));
  }
  return utf8Bytes("s:" + p);
}

/** FNV-1a 32 over UTF-8 of tagged parts separated by 0x1F, then murmur3 fmix32. Returns uint32. */
export function hash32(parts: readonly HashPart[]): number {
  let h = 0x811c9dc5;
  parts.forEach((p, i) => {
    if (i > 0) { h ^= SEP; h = Math.imul(h, 0x01000193); }
    for (const b of partBytes(p)) { h ^= b; h = Math.imul(h, 0x01000193); }
  });
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Seed for a battle run, alarm auto-resolution, endless offer stream, etc. */
export function deriveSeed(saveSeed: number, purpose: string, ...keys: HashPart[]): number {
  if (!Number.isSafeInteger(saveSeed) || saveSeed < 0 || saveSeed > 0xffffffff) throw new RangeError("saveSeed uint32");
  return hash32([saveSeed, purpose, ...keys]);
}

/** Uniform [0,1) decided by the key. */
export function unitRoll(saveSeed: number, purpose: string, ...keys: HashPart[]): number {
  return deriveSeed(saveSeed, purpose, ...keys) / 4294967296;
}

/** Deterministic weighted pick. Items with weight <= 0 are never chosen. Empty → null. */
export function pickWeighted<T>(items: readonly T[], weight: (t: T) => number, u: number): T | null {
  if (!(u >= 0 && u < 1)) throw new RangeError("u in [0,1)");
  let total = 0;
  for (const t of items) { const w = weight(t); if (w > 0 && Number.isFinite(w)) total += w; }
  if (total <= 0) return null;
  let x = u * total;
  for (const t of items) {
    const w = weight(t);
    if (!(w > 0 && Number.isFinite(w))) continue;
    if (x < w) return t;
    x -= w;
  }
  for (let i = items.length - 1; i >= 0; i--) { const t = items[i] as T; if (weight(t) > 0) return t; }
  return null;
}

/** Canonical JSON: object keys sorted by code unit, no whitespace, finite numbers only,
 * no undefined/function/symbol/bigint. -0 is written as 0. Used for state hashes and digests. */
export function canonicalJson(v: unknown): string {
  if (v === null) return "null";
  switch (typeof v) {
    case "boolean": return v ? "true" : "false";
    case "number":
      if (!Number.isFinite(v)) throw new TypeError("canonicalJson: non-finite number");
      return JSON.stringify(Object.is(v, -0) ? 0 : v);
    case "string": return JSON.stringify(v);
    case "object": {
      if (Array.isArray(v)) return "[" + v.map(canonicalJson).join(",") + "]";
      const proto = Object.getPrototypeOf(v);
      if (proto !== Object.prototype && proto !== null) throw new TypeError("canonicalJson: non-plain object");
      const o = v as Record<string, unknown>;
      const keys = Object.keys(o).sort();
      return "{" + keys.map(k => {
        if (o[k] === undefined) throw new TypeError("canonicalJson: undefined field " + k);
        return JSON.stringify(k) + ":" + canonicalJson(o[k]);
      }).join(",") + "}";
    }
    default: throw new TypeError("canonicalJson: unsupported " + typeof v);
  }
}

/** 8-hex fingerprint of a JSON value (checkpoint integrity, golden tests). Not cryptographic. */
export function stateHash(v: unknown): string {
  return hash32([canonicalJson(v)]).toString(16).padStart(8, "0");
}
