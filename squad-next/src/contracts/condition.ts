/** EV02 / Q05. Finite V0 fact vocabulary, not a scripting language. */
export type Fact =
  | { readonly kind: "stage-cleared"; readonly id: string }
  | { readonly kind: "actor-owned"; readonly id: string }
  | { readonly kind: "actor-present"; readonly id: string }
  | { readonly kind: "milestone"; readonly id: string }
  | { readonly kind: "scene-read"; readonly id: string };

export type Condition =
  | { readonly kind: "always" }
  | { readonly kind: "fact"; readonly fact: Fact }
  | { readonly kind: "not"; readonly child: Condition }
  | { readonly kind: "all" | "any"; readonly children: readonly Condition[] };

export type FactReader = (fact: Fact) => boolean | undefined;

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("condition: object required");
  }
  return value as Record<string, unknown>;
}
function keys(value: Record<string, unknown>, expected: readonly string[]): void {
  if (Object.keys(value).some(k => !expected.includes(k))) {
    throw new TypeError("condition: unexpected field");
  }
}
function readFact(value: unknown): Fact {
  const f = object(value);
  keys(f, ["kind", "id"]);
  const { kind, id } = f;
  if (typeof id !== "string" || !id.trim()) throw new TypeError("fact: id required");
  switch (kind) {
    case "stage-cleared": case "actor-owned": case "actor-present":
    case "milestone": case "scene-read": return { kind, id };
    default: throw new TypeError("fact: unknown kind");
  }
}
export function parseCondition(value: unknown, depth = 0): Condition {
  if (depth > 32) throw new TypeError("condition: nesting limit");
  const c = object(value);
  switch (c.kind) {
    case "always":
      keys(c, ["kind"]);
      return { kind: "always" };
    case "fact":
      keys(c, ["kind", "fact"]);
      return { kind: "fact", fact: readFact(c.fact) };
    case "not":
      keys(c, ["kind", "child"]);
      return { kind: "not", child: parseCondition(c.child, depth + 1) };
    case "all": case "any":
      keys(c, ["kind", "children"]);
      if (!Array.isArray(c.children) || c.children.length === 0) {
        throw new TypeError("condition: nonempty children required");
      }
      return { kind: c.kind, children: c.children.map(v => parseCondition(v, depth + 1)) };
    default: throw new TypeError("condition: unknown kind");
  }
}

/** Unknown propagates through the entire expression, even true OR unknown. */
function evaluate(c: Condition, read: FactReader): boolean | undefined {
  switch (c.kind) {
    case "always": return true;
    case "fact": {
      const value = read(c.fact);
      return typeof value === "boolean" ? value : undefined;
    }
    case "not": {
      const value = evaluate(c.child, read);
      return value === undefined ? undefined : !value;
    }
    case "all": case "any": {
      if (c.children.length === 0) return undefined;
      const values = c.children.map(child => evaluate(child, read));
      if (values.some(v => v === undefined)) return undefined;
      return c.kind === "all" ? values.every(v => v === true) : values.some(v => v === true);
    }
  }
}
export function eligible(c: Condition, read: FactReader): boolean {
  return evaluate(c, read) === true;
}
export function factsOf(c: Condition): readonly Fact[] {
  switch (c.kind) {
    case "always": return [];
    case "fact": return [c.fact];
    case "not": return factsOf(c.child);
    case "all": case "any": return c.children.flatMap(factsOf);
  }
}
