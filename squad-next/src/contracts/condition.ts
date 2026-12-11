/** EV02 / Q05. Finite, typed condition language. Not a scripting language: no eval, no strings
 * interpreted at runtime. Evaluation is three-valued: a fact/metric the reader cannot answer is
 * `undefined` (unknown) and makes the WHOLE expression unknown — even `true OR unknown` and
 * `NOT unknown`. `eligible` is true only for a definite true (fail closed).
 *
 * Adding a fact/metric kind = contract change (architect) + reader implementation (app/query owner)
 * + compiler support + tests. Content never invents kinds.
 */
import { z } from "zod";
import { Int, ref } from "./schema.ts";

const idFact = <K extends string, R extends Parameters<typeof ref>[0]>(kind: K, refKind: R) =>
  z.object({ kind: z.literal(kind), id: ref(refKind) }).strict();

export const FactSchema = z.discriminatedUnion("kind", [
  idFact("stage-cleared", "stage"),          // campaign: won at least once
  idFact("milestone", "milestone"),          // durable world/progress milestone reached
  idFact("actor-owned", "actor"),            // combat ownership (roster)
  idFact("actor-discovered", "actor"),       // npc lifecycle >= discovered
  idFact("actor-accompanying", "actor"),     // npc lifecycle == accompanying
  idFact("actor-settled", "actor"),          // npc lifecycle == settled
  idFact("actor-present", "actor"),          // settled and not away (dispatch)
  idFact("scene-read", "scene"),             // completed to the end in a formal session
  idFact("scene-finished", "scene"),         // read OR skipped (formal)
  idFact("feature", "feature"),              // permanent latch: grant key feature:<id> exists (set by reconcile the first time unlock is true)
  idFact("ammo-unlocked", "ammo"),
  idFact("development-done", "development"),
  idFact("facility-owned", "facility"),
  idFact("relic-collected", "relic"),
  z.object({ kind: z.literal("stage-set-complete"), id: ref("stage-set"),
    minStars: Int.refine(v => v >= 1 && v <= 3) }).strict(), // unknown if the set is not marked complete
  z.object({ kind: z.literal("alarm-open") }).strict(),       // any unresolved alarm exists
  z.object({ kind: z.literal("alarm-blocking") }).strict(),   // an unresolved blocking alarm exists
  // Trigger-context facts: known only while creating an occurrence from a trigger (else unknown).
  idFact("context-participant", "actor"),
  idFact("context-stage", "stage"),
  z.object({ kind: z.literal("context-outcome"), value: z.enum(["win", "loss", "aborted"]) }).strict(),
]);
export type Fact = z.infer<typeof FactSchema>;

const idMetric = <K extends string, R extends Parameters<typeof ref>[0]>(kind: K, refKind: R) =>
  z.object({ kind: z.literal(kind), id: ref(refKind) }).strict();
export const MetricSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("total-stars"), setId: ref("stage-set").nullable() }).strict(), // null = all campaign stages
  idMetric("stage-stars", "stage"),
  idMetric("bond-level", "actor"),
  idMetric("actor-level", "actor"),
  idMetric("actor-rank", "actor"),
  idMetric("upgrade-level", "upgrade-track"),
  idMetric("research-level", "research"),
  idMetric("guard-class-level", "guard-class"),
  idMetric("facility-level", "facility"),
  z.object({ kind: z.literal("day") }).strict(),
  z.object({ kind: z.literal("alarms-resolved") }).strict(),
  z.object({ kind: z.literal("owned-actors") }).strict(),
  z.object({ kind: z.literal("endless-best-segment") }).strict(),
]);
export type Metric = z.infer<typeof MetricSchema>;

export type Condition =
  | { readonly kind: "always" }
  | { readonly kind: "fact"; readonly fact: Fact }
  | { readonly kind: "compare"; readonly metric: Metric; readonly op: "gte" | "lte" | "eq"; readonly value: number }
  | { readonly kind: "not"; readonly child: Condition }
  | { readonly kind: "all" | "any"; readonly children: readonly Condition[] };

export const ConditionSchema: z.ZodType<Condition, z.ZodTypeDef, unknown> = z.lazy(() =>
  z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("always") }).strict(),
    z.object({ kind: z.literal("fact"), fact: FactSchema }).strict(),
    z.object({ kind: z.literal("compare"), metric: MetricSchema,
      op: z.enum(["gte", "lte", "eq"]), value: Int }).strict(),
    z.object({ kind: z.literal("not"), child: ConditionSchema }).strict(),
    z.object({ kind: z.literal("all"), children: z.array(ConditionSchema).min(1) }).strict(),
    z.object({ kind: z.literal("any"), children: z.array(ConditionSchema).min(1) }).strict(),
  ]) as unknown as z.ZodType<Condition, z.ZodTypeDef, unknown>);

export const MAX_CONDITION_DEPTH = 32;
function depth(c: Condition): number {
  switch (c.kind) {
    case "not": return 1 + depth(c.child);
    case "all": case "any": return 1 + Math.max(...c.children.map(depth));
    default: return 1;
  }
}
/** Throws TypeError("condition: ...") on any invalid input. */
export function parseCondition(value: unknown): Condition {
  const r = ConditionSchema.safeParse(value);
  if (!r.success) throw new TypeError("condition: " + (r.error.issues[0]?.message ?? "invalid"));
  if (depth(r.data) > MAX_CONDITION_DEPTH) throw new TypeError("condition: nesting limit");
  return r.data;
}

export type FactReader = (fact: Fact) => boolean | undefined;
export type MetricReader = (metric: Metric) => number | undefined;
export type Tri = boolean | undefined;

/** Three-valued evaluation; unknown propagates through the entire expression. */
export function evaluate(c: Condition, readFact: FactReader, readMetric?: MetricReader): Tri {
  switch (c.kind) {
    case "always": return true;
    case "fact": {
      const v = readFact(c.fact);
      return typeof v === "boolean" ? v : undefined;
    }
    case "compare": {
      const n = readMetric ? readMetric(c.metric) : undefined;
      if (typeof n !== "number" || !Number.isFinite(n)) return undefined;
      return c.op === "gte" ? n >= c.value : c.op === "lte" ? n <= c.value : n === c.value;
    }
    case "not": {
      const v = evaluate(c.child, readFact, readMetric);
      return v === undefined ? undefined : !v;
    }
    case "all": case "any": {
      if (c.children.length === 0) return undefined;
      const vs = c.children.map(ch => evaluate(ch, readFact, readMetric));
      if (vs.some(v => v === undefined)) return undefined;
      return c.kind === "all" ? vs.every(v => v === true) : vs.some(v => v === true);
    }
  }
}
export function eligible(c: Condition, readFact: FactReader, readMetric?: MetricReader): boolean {
  return evaluate(c, readFact, readMetric) === true;
}
export function factsOf(c: Condition): readonly Fact[] {
  switch (c.kind) {
    case "fact": return [c.fact];
    case "not": return factsOf(c.child);
    case "all": case "any": return c.children.flatMap(factsOf);
    default: return [];
  }
}
export function metricsOf(c: Condition): readonly Metric[] {
  switch (c.kind) {
    case "compare": return [c.metric];
    case "not": return metricsOf(c.child);
    case "all": case "any": return c.children.flatMap(metricsOf);
    default: return [];
  }
}
/** True when the condition reads trigger-context facts (only valid in trigger/variant conditions). */
export function usesContext(c: Condition): boolean {
  return factsOf(c).some(f => f.kind.startsWith("context-"));
}
export const ALWAYS: Condition = Object.freeze({ kind: "always" });
