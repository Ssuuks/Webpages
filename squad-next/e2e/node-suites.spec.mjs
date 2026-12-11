// Runs every e2e/*.node.mjs browser suite (node:test + Playwright library + Vite dev server) as one
// Playwright test each, so `npm run e2e` (and --grep) covers suites that reuse node:test registries
// such as tests/save-contract.suite.mjs.
import { test, expect } from "@playwright/test";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const suites = readdirSync(resolve(root, "e2e")).filter(f => f.endsWith(".node.mjs")).sort();

for (const file of suites) {
  test(`node suite ${file}`, async () => {
    test.setTimeout(180_000);
    const r = spawnSync(process.execPath, ["--experimental-strip-types", "--disable-warning=ExperimentalWarning", "--test",
      "--test-reporter=spec", `e2e/${file}`], { cwd: root, encoding: "utf8", timeout: 170_000 });
    const out = `${r.stdout}\n${r.stderr}`;
    console.log(out);
    expect(r.status, out).toBe(0);
    expect(out).not.toMatch(/\b(skipped|todo) [1-9]/);
  });
}
