// Build-output guard (V0-01, DIP-10 §7-4·5): the browser bundle must not carry tests/fixtures,
// e2e harnesses, the Node content compiler, or service-worker registration. String scan of dist/.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

const root = resolve(import.meta.dirname, "..");
const dist = join(root, "dist");
const walk = (d) => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const rel = (p) => relative(root, p).split(sep).join("/");

if (!existsSync(join(dist, "index.html"))) { console.error("check-dist: dist/index.html missing (run vite build)"); process.exit(1); }

// Markers: fixed paths plus every string literal (>= 8 chars) found in tests/fixtures that src/ does not
// also contain — so a newly added fixture is covered without editing this script.
const srcText = walk(join(root, "src")).filter(p => p.endsWith(".ts")).map(p => readFileSync(p, "utf8")).join("\n");
const markers = new Set(["tests/fixtures", "catalog-fixture", "save-contract.suite", "tools/content", "/e2e/"]);
const fixtureDir = join(root, "tests", "fixtures");
if (existsSync(fixtureDir)) for (const f of walk(fixtureDir)) {
  for (const m of readFileSync(f, "utf8").matchAll(/"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)) {
    const lit = m[1] ?? m[2] ?? m[3] ?? "";
    if (lit.length >= 8 && !lit.includes("${") && !lit.includes("\\") && !srcText.includes(lit)) markers.add(lit);
  }
}
const forbidden = [/navigator\.serviceWorker/, /serviceWorker\.register/];

const problems = [];
const files = walk(dist);
for (const f of files) {
  const r = rel(f);
  if (/(^|\/)(tests|fixtures|e2e|tools)(\/|$)/.test(r.slice("dist/".length))) problems.push(`${r}: test/tool path in bundle`);
  if (!/\.(html|js|mjs|css|json|map|txt|svg)$/.test(f)) continue;
  const text = readFileSync(f, "utf8");
  for (const m of markers) if (text.includes(m)) problems.push(`${r}: contains fixture/test marker ${JSON.stringify(m)}`);
  for (const re of forbidden) if (re.test(text)) problems.push(`${r}: forbidden ${re}`);
}
// DIP-01 §4-9/§5: every adopted file the catalog names ships byte-identical; a release build ships a
// release-profile catalog (no provisional data).
const catPath = join(dist, "catalog.json");
const release = process.env.SQUAD_NEXT_RELEASE === "1";
if (existsSync(catPath)) {
  const cat = JSON.parse(readFileSync(catPath, "utf8"));
  if (release && cat.profile !== "release") problems.push(`dist/catalog.json: profile ${cat.profile} in a release build`);
  for (const a of cat.assets ?? []) {
    if (a.use?.kind !== "asset") continue;
    const f = join(dist, a.use.file.uri);
    if (!existsSync(f)) { problems.push(`dist/${a.use.file.uri}: missing (asset ${a.id}; run asset-audit --sync)`); continue; }
    const sha = createHash("sha256").update(readFileSync(f)).digest("hex");
    if (sha !== a.use.file.sha256) problems.push(`dist/${a.use.file.uri}: sha256 ≠ catalog (asset ${a.id})`);
  }
} else if (release) problems.push("dist/catalog.json: missing in a release build");
if (problems.length) { console.error("check-dist FAILED\n" + problems.join("\n")); process.exit(1); }
console.log(`check-dist: ok (${files.length} files, ${markers.size} markers)`);
