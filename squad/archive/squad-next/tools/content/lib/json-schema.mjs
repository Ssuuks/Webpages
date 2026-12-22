// Minimal JSON Schema (2020-12) validator for the keywords ART-HANDOFF-SCHEMA.json uses:
// type const enum required properties additionalProperties pattern minLength minimum maximum
// exclusiveMinimum items prefixItems minItems maxItems uniqueItems dependentRequired allOf anyOf not
// if/then $ref(#/$defs/...). Unknown keywords make validation fail closed (schema drift is reported).
const KNOWN = new Set(["$schema", "$id", "title", "description", "$defs", "type", "const", "enum", "required",
  "properties", "additionalProperties", "pattern", "minLength", "minimum", "maximum", "exclusiveMinimum", "items",
  "prefixItems", "minItems", "maxItems", "uniqueItems", "dependentRequired", "allOf", "anyOf", "not", "if", "then", "$ref"]);

const typeOf = (v) => (v === null ? "null" : Array.isArray(v) ? "array" : Number.isInteger(v) ? "integer" : typeof v);
const typeOk = (t, v) => { const a = typeOf(v); return a === t || (t === "number" && a === "integer"); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function validateJsonSchema(root, value) {
  const errors = [];
  const walk = (s, v, at) => {
    if (s === true) return; if (s === false) { errors.push(`${at}: not allowed`); return; }
    for (const k of Object.keys(s)) if (!KNOWN.has(k)) { errors.push(`${at}: unsupported schema keyword ${k}`); return; }
    if (s.$ref) {
      const m = /^#\/\$defs\/(.+)$/.exec(s.$ref);
      const t = m && root.$defs?.[m[1]];
      if (!t) { errors.push(`${at}: unresolved $ref ${s.$ref}`); return; }
      walk(t, v, at);
    }
    if (s.type !== undefined) {
      const ts = Array.isArray(s.type) ? s.type : [s.type];
      if (!ts.some(t => typeOk(t, v))) { errors.push(`${at}: expected ${ts.join("|")}`); return; }
    }
    if ("const" in s && !same(s.const, v)) errors.push(`${at}: must be ${JSON.stringify(s.const)}`);
    if (s.enum && !s.enum.some(e => same(e, v))) errors.push(`${at}: must be one of ${s.enum.join(",")}`);
    if (typeof v === "string") {
      if (s.minLength !== undefined && [...v].length < s.minLength) errors.push(`${at}: shorter than ${s.minLength}`);
      if (s.pattern && !new RegExp(s.pattern, "u").test(v)) errors.push(`${at}: does not match ${s.pattern}`);
    }
    if (typeof v === "number") {
      if (s.minimum !== undefined && v < s.minimum) errors.push(`${at}: < ${s.minimum}`);
      if (s.maximum !== undefined && v > s.maximum) errors.push(`${at}: > ${s.maximum}`);
      if (s.exclusiveMinimum !== undefined && v <= s.exclusiveMinimum) errors.push(`${at}: <= ${s.exclusiveMinimum}`);
    }
    if (Array.isArray(v)) {
      if (s.minItems !== undefined && v.length < s.minItems) errors.push(`${at}: fewer than ${s.minItems} items`);
      if (s.maxItems !== undefined && v.length > s.maxItems) errors.push(`${at}: more than ${s.maxItems} items`);
      if (s.uniqueItems && new Set(v.map(x => JSON.stringify(x))).size !== v.length) errors.push(`${at}: duplicate items`);
      const pre = s.prefixItems ?? [];
      v.forEach((x, i) => { const sub = i < pre.length ? pre[i] : s.items; if (sub !== undefined) walk(sub, x, `${at}[${i}]`); });
    }
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      for (const r of s.required ?? []) if (!(r in v)) errors.push(`${at}: missing ${r}`);
      for (const [k, deps] of Object.entries(s.dependentRequired ?? {})) if (k in v) for (const d of deps) if (!(d in v)) errors.push(`${at}: ${k} requires ${d}`);
      for (const [k, x] of Object.entries(v)) {
        if (s.properties && k in s.properties) walk(s.properties[k], x, `${at}.${k}`);
        else if (s.additionalProperties !== undefined) walk(s.additionalProperties, x, `${at}.${k}`);
      }
    }
    for (const sub of s.allOf ?? []) walk(sub, v, at);
    if (s.anyOf && !s.anyOf.some(sub => validateJsonSchema({ ...sub, $defs: root.$defs }, v).length === 0)) errors.push(`${at}: matches none of anyOf`);
    if (s.not && validateJsonSchema({ ...s.not, $defs: root.$defs }, v).length === 0) errors.push(`${at}: matches a forbidden schema`);
    if (s.if) {
      const ok = validateJsonSchema({ ...s.if, $defs: root.$defs }, v).length === 0;
      if (ok && s.then) walk(s.then, v, at);
    }
  };
  walk(root, value, "$");
  return errors;
}
