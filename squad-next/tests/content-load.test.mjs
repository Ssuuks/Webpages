// DIP-01 §5 runtime load + slot resolution (src/content/load.ts, src/content/assets.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { loadCatalog } from "../src/content/load.ts";
import { assetIndex, resolveAsset } from "../src/content/assets.ts";
import { makeCatalog } from "./fixtures/catalog-fixture.mjs";

const file = { uri: "assets/p.png", mime: "image/png", bytes: 10, sha256: "a".repeat(64), width: 4, height: 4 };
const src = { path: "art/DELIVERY.json", status: "approved", anchor: "d", approvalRef: "x" };
const slot = (id, kind, use) => ({ id, kind, demand: { demandId: "d." + id, scope: "V0", priority: "P0", required: true },
  use, reveal: { kind: "always" }, source: src });
const asset = { kind: "asset", renditionId: "r1", file,
  render: { fit: "contain", cropRect: null, anchor: null, focalPoint: null, textSafeArea: null, worldSize: null, hitArea: null,
    layer: null, alpha: null, filter: null },
  animation: null,
  semantic: { subjectId: "p", actorId: null, sceneId: null, regionId: null, variant: null, expression: null, outfit: null,
    pose: null, facing: null, tier: null, state: null, level: null } };

function withAssets(profile = "dev") {
  const c = makeCatalog();
  return { ...c, profile, assets: [...c.assets,
    slot("p_img", "portrait", asset), slot("bg_n", "background", { kind: "neutral" }),
    slot("cg_a", "cg", { kind: "alias", key: "bg_n" }), slot("cg_b", "cg", { kind: "alias", key: "cg_a" }),
    slot("ic_o", "icon", { kind: "omit" }),
  ] };
}

test("loadCatalog: release build refuses a dev catalog; expected catalogId is enforced; defects throw", () => {
  assert.equal(loadCatalog(withAssets("dev"), { release: false }).profile, "dev");
  assert.throws(() => loadCatalog(withAssets("dev"), { release: true }), /profile "dev" in a release build/);
  assert.equal(loadCatalog(withAssets("release"), { release: true }).profile, "release");
  const id = loadCatalog(withAssets(), { release: false }).catalogId;
  assert.throws(() => loadCatalog(withAssets(), { release: false, catalogId: id + "x" }), /≠ expected/);
  assert.throws(() => loadCatalog({ ...withAssets(), assets: [...makeCatalog().assets, slot("cg_x", "cg", { kind: "alias", key: "nope" })] }, { release: false }), /alias/);
});

test("resolveAsset: image / builtin / alias chain with via / omit / absent", () => {
  const ix = assetIndex(loadCatalog(withAssets(), { release: false }));
  const img = resolveAsset(ix, "p_img");
  assert.equal(img.kind, "image"); assert.equal(img.url, "assets/p.png"); assert.deepEqual(img.via, []);
  assert.deepEqual(resolveAsset(ix, "bg_n"), { kind: "builtin", slotId: "bg_n", present: "neutral", via: [] });
  assert.deepEqual(resolveAsset(ix, "cg_b"), { kind: "builtin", slotId: "cg_b", present: "neutral", via: ["cg_b", "cg_a"] });
  assert.deepEqual(resolveAsset(ix, "ic_o"), { kind: "omit", slotId: "ic_o", via: [] });
  assert.deepEqual(resolveAsset(ix, null), { kind: "absent", slotId: null });
  assert.deepEqual(resolveAsset(ix, "unknown"), { kind: "absent", slotId: "unknown" });
});
