// V0-01 smoke: the production build boots to a defined screen at 390×844 without page errors.
// Expected screen follows the presence of public/catalog.json (V0-03): absent → data-error, present → ready.
import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const hasCatalog = existsSync(resolve(import.meta.dirname, "..", "public", "catalog.json"));

test("V0-01 boot: built app reaches its boot screen, no SW, no page errors", async ({ page }) => {
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("./");
  const app = page.locator("#app");
  await expect(app).toHaveAttribute("data-boot", hasCatalog ? "ready" : "data-error");
  if (!hasCatalog) await expect(app).toContainText("catalog.json");
  expect(await page.evaluate(() => navigator.serviceWorker?.controller ?? null)).toBeNull();
  expect(errors).toEqual([]);
});

// Composition-root paths with a routed catalog (fixture served by the test only, never bundled).
test("V0-01 boot: valid catalog → ready(준비 중); schema-invalid catalog → data-error", async ({ page }) => {
  const { makeCatalog } = await import("../tests/fixtures/catalog-fixture.mjs");
  const good = makeCatalog();
  let body = JSON.stringify(good);
  await page.route("**/catalog.json", r => r.fulfill({ status: 200, contentType: "application/json", body }));
  await page.goto("./");
  const app = page.locator("#app");
  await expect(app).toHaveAttribute("data-boot", "ready");
  await expect(app).toHaveAttribute("data-catalog-id", good.catalogId);
  body = JSON.stringify({ ...good, stages: "broken" });
  await page.reload();
  await expect(app).toHaveAttribute("data-boot", "data-error");
  await expect(app).toContainText("catalog.json:");
});
