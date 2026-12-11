/** Shared parsing primitives for every contract (catalog, state, commands).
 * Owner: architect. Product modules import types from contracts; they never re-declare shapes.
 * Rules: strict objects (unknown field = error), explicit null instead of optional fields,
 * safe integers for every count/amount, ids in one lexical form, relative asset paths only.
 */
import { z } from "zod";

export type DeepReadonly<T> =
  T extends (...args: never[]) => unknown ? T :
  T extends readonly (infer U)[] ? readonly DeepReadonly<U>[] :
  T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;

/** Lowercase id: letters, digits, `_` and single separators `.` `:` `-` `@`. Max 96 chars.
 * `@` is reserved for derived occurrence ids (sceneId@triggerKey); catalog definitions never use it. */
export const ID_RE = /^[a-z][a-z0-9_]*(?:[.:@-][a-z0-9_]+)*$/;
export const Id = z.string().max(96).regex(ID_RE, "invalid id");
export const DefIdText = Id.refine(v => !v.includes("@"), "definition ids cannot contain @");
export const Text = z.string().min(1).max(4000).refine(v => v.trim().length > 0, "blank text");
export const Int = z.number().int().refine(Number.isSafeInteger, "safe integer");
export const Nat = Int.refine(v => v >= 0, "nonnegative");
export const Pos = Int.refine(v => v >= 1, "positive");
export const Uint32 = Int.refine(v => v >= 0 && v <= 0xffffffff, "uint32");
export const Real = z.number().finite();
export const Frac = Real.refine(v => v >= 0 && v <= 1, "fraction 0..1");
export const RelPath = z.string().min(1).max(260).refine(p =>
  !p.startsWith("/") && !p.includes("\\") && !/[:?#%]/.test(p) &&
  !p.split("/").some(s => s === "" || s === "." || s === ".."), "unsafe relative path");
export const Sha256Hex = z.string().regex(/^[0-9a-f]{64}$/, "sha256 hex");

/* ---------- definition/reference collector ----------
 * Catalog parsing registers every definition id and every reference while zod walks the input.
 * parseCatalog checks duplicates and dangling references after the walk. Outside parseCatalog the
 * collector is null and defId/ref behave as plain ids (e.g. parseCondition standalone).
 */
export type RefKind =
  | "feature" | "milestone" | "world" | "stage" | "stage-set" | "encounter" | "enemy" | "boss"
  | "gun" | "ammo" | "special" | "actor" | "speaker" | "kit" | "star-rule" | "currency" | "item"
  | "reward-table" | "grant-rule" | "shop" | "call-pool" | "research" | "development"
  | "destination" | "location" | "visual-tier" | "building" | "service" | "decor" | "guard-class"
  | "facility" | "slot" | "equipment" | "alarm" | "defense-encounter" | "card" | "relic"
  | "synergy" | "mutator" | "ambient" | "hint" | "scene" | "upgrade-track"
  | "audio-cue"
  | "asset" | "asset:portrait" | "asset:fullbody" | "asset:cutin" | "asset:cg" | "asset:background"
  | "asset:sprite" | "asset:atlas" | "asset:icon" | "asset:vfx" | "asset:ui" | "asset:font" | "asset:audio";

type Collector = {
  defs: Map<RefKind, Map<string, number>>;
  refs: { kind: RefKind; id: string }[];
};
let collector: Collector | null = null;

export function withCollector<T>(run: () => T): { value: T; defs: Collector["defs"]; refs: Collector["refs"] } {
  if (collector) throw new Error("collector is not re-entrant");
  collector = { defs: new Map(), refs: [] };
  try {
    const value = run();
    return { value, defs: collector.defs, refs: collector.refs };
  } finally {
    collector = null;
  }
}
/** Register a definition id explicitly (for ids validated by another schema, e.g. enums). */
export function registerDef(kind: RefKind, id: string): void { record(kind, id); }
function record(kind: RefKind, id: string): void {
  if (!collector) return;
  let m = collector.defs.get(kind);
  if (!m) collector.defs.set(kind, (m = new Map()));
  m.set(id, (m.get(id) ?? 0) + 1);
}
/** A definition id of the given kind(s). The first kind is the primary namespace. */
export const defId = (...kinds: RefKind[]) =>
  DefIdText.transform(v => { for (const k of kinds) record(k, v); return v; });
/** A reference that must resolve to a definition of `kind` in the same catalog. */
export const ref = (kind: RefKind) =>
  Id.transform(v => { collector?.refs.push({ kind, id: v }); return v; });

export function deepFreeze<T>(v: T): DeepReadonly<T> {
  if (v && typeof v === "object" && !Object.isFrozen(v)) {
    for (const child of Object.values(v)) deepFreeze(child);
    Object.freeze(v);
  }
  return v as DeepReadonly<T>;
}

/** Shortens a zod error to one deterministic message (first issue path + message). */
export function firstIssue(e: unknown): string {
  if (e instanceof z.ZodError) {
    const i = e.issues[0];
    return i ? `${i.path.join(".") || "<root>"}: ${i.message}` : "invalid";
  }
  return e instanceof Error ? e.message : String(e);
}
