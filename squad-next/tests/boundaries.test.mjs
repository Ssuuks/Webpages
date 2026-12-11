// Executable architecture contract (br-c-design/00-architecture.md §4). Applies to every file
// added later; today it enforces src/contracts and src/battle/common.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve, dirname, sep } from "node:path";

const root = resolve(import.meta.dirname, "..");
const srcDir = join(root, "src");
const files = (d) => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? files(p) : p.endsWith(".ts") ? [p] : []; });
const layerOf = (rel) => {
  const [a, b] = rel.split("/");
  if (a === "battle") return b === "common" ? "battle/common" : `battle/${b}`;
  return a.endsWith(".ts") ? a.slice(0, -3) : a; // main.ts -> "main"
};
// Allowed target layers per source layer ("battle/*" = any mode's own dir handled below).
const ALLOW = {
  contracts: ["contracts"],
  content: ["contracts", "content"],
  domain: ["contracts", "domain"],
  "battle/common": ["contracts", "battle/common"],
  app: ["contracts", "domain", "content", "battle/common", "battle/runner", "battle/endless", "battle/defense", "app"],
  platform: ["contracts", "platform"],
  render: ["contracts", "render"],
  ui: ["contracts", "render", "ui"],
  main: ["*"],
};
const PURE = new Set(["contracts", "content", "domain", "battle/common", "battle/runner", "battle/endless", "battle/defense"]);
const FORBIDDEN_GLOBALS = /\b(Math\.random|Date\.now|new Date\(|performance\.now|document\.|window\.|localStorage|sessionStorage|indexedDB|crypto\.|setTimeout|setInterval|requestAnimationFrame)\b/;
const PACKAGES = new Set(["zod"]);

test("C00: import direction and runtime isolation from legacy squad/", () => {
  const problems = [];
  for (const f of files(srcDir)) {
    const rel = relative(srcDir, f).split(sep).join("/");
    const layer = layerOf(rel);
    const text = readFileSync(f, "utf8");
    const allowed = ALLOW[layer] ?? (layer.startsWith("battle/") ? ["contracts", "battle/common", layer] : null);
    if (!allowed) { problems.push(`${rel}: unknown layer ${layer}`); continue; }
    for (const m of text.matchAll(/(?:import|export)\s[^"']*?from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g)) {
      const spec = m[1] ?? m[2];
      if (!spec.startsWith(".")) { if (!PACKAGES.has(spec) && !spec.startsWith("node:")) problems.push(`${rel}: package ${spec}`);
        if (spec.startsWith("node:") && layer !== "main") problems.push(`${rel}: node builtin in browser code`); continue; }
      const target = resolve(dirname(f), spec);
      if (!target.startsWith(srcDir + sep)) { problems.push(`${rel}: import outside src (${spec})`); continue; }
      const tl = layerOf(relative(srcDir, target).split(sep).join("/"));
      if (!allowed.includes("*") && !allowed.includes(tl)) problems.push(`${rel}: ${layer} -> ${tl}`);
    }
    if (PURE.has(layer)) {
      const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
      const g = code.match(FORBIDDEN_GLOBALS);
      if (g) problems.push(`${rel}: forbidden global ${g[0]} in pure layer`);
    }
  }
  assert.deepEqual(problems, []);
});
