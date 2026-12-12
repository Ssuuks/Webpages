// npm run verify:battle — L2 determinism/bot layer (DIP-10 §1·§2). Runs tests/determinism-*.test.mjs
// (the runner/endless/defense harnesses added by V0-06 and later). No harness → exit 1 (HOLD), never
// an empty PASS. Extra args are forwarded to node --test (e.g. --test-name-pattern=...).
import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const files = readdirSync(join(root, "tests")).filter(n => /^determinism-.+\.test\.mjs$/.test(n)).sort()
  .map(n => join("tests", n));
if (files.length === 0) {
  console.error("verify:battle HOLD — no tests/determinism-*.test.mjs yet (added by V0-06 Runner harness).");
  process.exit(1);
}
const r = spawnSync(process.execPath, ["--experimental-strip-types", "--disable-warning=ExperimentalWarning",
  "--test", ...process.argv.slice(2), ...files], { cwd: root, stdio: "inherit" });
process.exit(r.status ?? 1);
