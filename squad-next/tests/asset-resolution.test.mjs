// U08-assets — DIP-01 §5, DIP-09 §4, ResolvedAsset.
// #260 already ships the resolver; these synthetic fixtures extend its contract coverage.
import test from "node:test";
import assert from "node:assert/strict";
import { assetIndex, resolveAsset } from "../src/content/assets.ts";
import { loadCatalog } from "../src/content/load.ts";
import { asset, makeCatalog, fact } from "./fixtures/catalog-fixture.mjs";

const image = asset("fx_resolution_image", "portrait");
const alias = (id, key) => asset(id, "portrait", { kind: "alias", key });
const fallback = (id, kind) => asset(id, "portrait", { kind });
const slots = [
  { ...image, reveal: fact("milestone", "m_two") },
  alias("fx_resolution_alias_a", image.id),
  alias("fx_resolution_alias_b", "fx_resolution_alias_a"),
  ...["portrait_text", "silhouette", "neutral", "omit"].map(kind =>
    fallback("fx_resolution_" + kind, kind)),
  ...["portrait_text", "silhouette", "neutral", "omit"].map(kind =>
    alias("fx_resolution_alias_" + kind, "fx_resolution_" + kind)),
];
function registry(reverse = false) {
  const c = makeCatalog();
  return assetIndex(loadCatalog({
    ...c, profile: "dev", assets: [...c.assets, ...(reverse ? [...slots].reverse() : slots)],
  }, { release: false }));
}

test("U08-assets: image and multi-hop alias preserve requested slot, terminal metadata, and ordered via", () => {
  const ix = registry();
  const def = ix.get(image.id);
  const expected = { kind: "image", slotId: image.id, def, url: image.use.file.uri, via: [] };
  assert.deepEqual(resolveAsset(ix, image.id), expected);
  assert.deepEqual(resolveAsset(ix, "fx_resolution_alias_b"), {
    ...expected, slotId: "fx_resolution_alias_b",
    via: ["fx_resolution_alias_b", "fx_resolution_alias_a"],
  });
  // A reveal predicate is not an execution-time guard; no facts/state are needed.
  assert.notEqual(def.reveal.kind, "always");
  // #260 relative URI is intentional for relocatable Vite base "./".
  assert.equal(new URL(expected.url, "https://example.invalid/repo/squad-next/").pathname,
    "/repo/squad-next/" + image.use.file.uri);
});

test("U08-assets: each approved builtin is distinct, including through an alias", () => {
  const ix = registry();
  for (const present of ["portrait_text", "silhouette", "neutral"]) {
    const id = "fx_resolution_" + present;
    const aliasId = "fx_resolution_alias_" + present;
    assert.deepEqual(resolveAsset(ix, id), { kind: "builtin", slotId: id, present, via: [] });
    assert.deepEqual(resolveAsset(ix, aliasId), {
      kind: "builtin", slotId: aliasId, present, via: [aliasId],
    });
  }
});

test("U08-assets: approved omit is not absent or a builtin", () => {
  const ix = registry();
  const id = "fx_resolution_omit", aliasId = "fx_resolution_alias_omit";
  assert.deepEqual(resolveAsset(ix, id), { kind: "omit", slotId: id, via: [] });
  assert.deepEqual(resolveAsset(ix, aliasId), { kind: "omit", slotId: aliasId, via: [aliasId] });
  for (const slotId of [null, "fx_resolution_unregistered", image.use.renditionId, image.use.file.uri]) {
    assert.deepEqual(resolveAsset(ix, slotId), { kind: "absent", slotId });
  }
});

test("U08-assets: broken and cyclic aliases are absent in defensive synthetic registries", () => {
  // parseCatalog normally rejects these; bypass it only to exercise resolver's guard.
  const a = alias("broken", "missing"), b = alias("cycle_a", "cycle_b");
  const c = alias("cycle_b", "cycle_a"), d = alias("self", "self");
  const ix = new Map([a, b, c, d].map(s => [s.id, s]));
  for (const slotId of ix.keys()) {
    assert.deepEqual(resolveAsset(ix, slotId), { kind: "absent", slotId });
  }
});

test("U08-assets: repeatability, registry order independence, and no registry mutation", () => {
  const ix = registry(), reversed = registry(true);
  const before = structuredClone([...ix]);
  for (const id of [...slots.map(s => s.id), null, "fx_resolution_missing"]) {
    const first = resolveAsset(ix, id);
    assert.deepEqual(resolveAsset(ix, id), first);
    assert.deepEqual(resolveAsset(reversed, id), first);
  }
  assert.deepEqual([...ix], before);
});
