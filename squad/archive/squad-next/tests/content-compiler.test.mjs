// V0-03 content compiler (DIP-01 §8): DT01-a..e, EV02-a, AS01-a, Q07 on synthetic MD / data / delivery.
// U03-block · U03-ids · U03-assets units are exercised through compile() and directly.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { compile, run, CompileError } from "../tools/content/compile.mjs";
import { extractSceneBlocks, linesToSteps } from "../tools/content/lib/runtime-block.mjs";
import { computeCatalogId, computeSourceDigest } from "../tools/content/lib/ids.mjs";
import { visibility } from "../tools/content/lib/assets.mjs";
import { validateJsonSchema } from "../tools/content/lib/json-schema.mjs";
import { imageHeader } from "../tools/content/asset-audit.mjs";
import { parseCatalog } from "../src/contracts/catalog.ts";
import { makeCatalog } from "./fixtures/catalog-fixture.mjs";
import { SCENE_MD, deliveryFor, makeContentRepo, png } from "./support/content-repo.mjs";

const dev = (r, over = {}) => compile({ appRoot: r.appRoot, repoRoot: r.repoRoot, profile: "dev", scope: "V0", ...over });
function withRepo(opts, fn) { const r = makeContentRepo(opts); try { return fn(r); } finally { r.cleanup(); } }
const failsWith = (fn, re) => assert.throws(fn, e => e instanceof CompileError && re.test(e.message), String(re));

test("compile: synthetic sources → a catalog that parseCatalog accepts at runtime", () => withRepo({}, r => {
  const out = dev(r);
  const c = parseCatalog(JSON.parse(out.outputs["public/catalog.json"]));
  assert.equal(c.catalogId, out.lock.catalogId);
  assert.match(c.catalogId, /^c-[0-9a-f]{8}$/);
  assert.equal(c.profile, "dev");
  assert.deepEqual(c.scenes.map(s => s.id), ["sc_join"]);
  assert.deepEqual(c.assets.map(a => a.id).sort(), ["bg_one", "cg_one", "p_hero"]);
}));

test("DT01-a: draft/reference_only blocks are never compiled; approved without runtime is reported", () => withRepo({}, r => {
  const out = dev(r);
  assert.ok(!out.catalog.scenes.some(s => s.id === "sc_draft"));
  assert.deepEqual(out.report.narrative.approvedWithoutRuntime, [{ sceneID: "sc_noruntime", path: "lore/a.md" }]);
  assert.equal(out.report.narrative.skippedNotApproved, 1);
  failsWith(() => withRepo({}, r2 => compile({ appRoot: r2.appRoot, repoRoot: r2.repoRoot, profile: "release", scope: "V0" })),
    /approved scene without runtime block/);
}));

test("DT01-b: release profile rejects provisional data", () => withRepo({
  mutateData: c => ({ ...c, currencies: [{ ...c.currencies[0], source: { ...c.currencies[0].source, status: "provisional", approvalRef: "legacy-provisional" } }] }),
}, r => {
  assert.equal(dev(r).catalog.currencies[0].source.status, "provisional");     // dev allows (UD-01)
  failsWith(() => compile({ appRoot: r.appRoot, repoRoot: r.repoRoot, profile: "release", scope: "V0" }), /provisional/);
}));

test("DT01-c: the same sceneID in two sources fails and names both paths", () => withRepo({}, r => {
  r.write("lore/b.md", SCENE_MD());
  r.write("squad-next/content/sources.json", JSON.stringify({ ...JSON.parse(r.read("squad-next/content/sources.json")),
    narrative: [{ path: "lore/a.md" }, { path: "lore/b.md" }] }));
  failsWith(() => dev(r), /duplicate sceneID sc_join: lore\/a\.md and lore\/b\.md/);
}));

test("DT01-d / Q07: --check passes on fresh outputs and fails after a one-byte source change", () => withRepo({}, r => {
  assert.equal(run({ appRoot: r.appRoot, repoRoot: r.repoRoot, profile: "dev", scope: "V0", check: false }).ok, true);
  const okCheck = run({ appRoot: r.appRoot, repoRoot: r.repoRoot, profile: "dev", scope: "V0", check: true });
  assert.equal(okCheck.ok, true, okCheck.messages.join("\n"));
  r.write("lore/a.md", SCENE_MD({ text: "Synthetic linE" }));
  const stale = run({ appRoot: r.appRoot, repoRoot: r.repoRoot, profile: "dev", scope: "V0", check: true });
  assert.equal(stale.ok, false);
  assert.ok(stale.messages.some(m => m.includes("public/catalog.json")));
  assert.ok(stale.messages.some(m => m.includes("changed source lore/a.md")));
  // a different profile/scope is validated, not compared with the committed dev/V0 outputs
  assert.equal(run({ appRoot: r.appRoot, repoRoot: r.repoRoot, profile: "dev", scope: "V1", check: true }).ok, true);
}));

test("DT01-e: dialogue text is copied verbatim (trim only), speakers map to say/narrate with default portraits", () => withRepo({
  md: SCENE_MD({ text: "가나다 … “따옴표” 그대로!" }),
}, r => {
  const steps = dev(r).catalog.scenes[0].variants[0].steps;
  assert.deepEqual(steps, [
    { kind: "background", assetId: "bg_one" },
    { kind: "say", speakerId: "hero", portraitId: "p_hero", expression: null, text: "가나다 … “따옴표” 그대로!" },
    { kind: "say", speakerId: "cmd", portraitId: null, expression: null, text: "Synthetic reply" },
    { kind: "narrate", text: "Synthetic narration" },
  ]);
  assert.equal(linesToSteps([{ who: "x", text: "a".repeat(4000) }], { speakers: {}, portraitOf: () => null }, "w")[0].text.length, 4000);
  assert.throws(() => linesToSteps([{ who: "x", text: "a".repeat(4001) }], { speakers: {}, portraitOf: () => null }, "w"), /never truncated/);
  assert.throws(() => linesToSteps([{ who: "center", text: "x" }], { speakers: {}, portraitOf: () => null }, "w"), /runtime\.steps/);
}));

test("EV02-a: a runtime condition with an unknown fact kind fails the compile", () => withRepo({
  md: SCENE_MD({ condition: "{kind: fact, fact: {kind: moon-phase}}" }),
}, r => failsWith(() => dev(r), /scenes\.0\.condition\.fact\.kind: Invalid discriminator/)));

test("U03-block: only fenced yaml blocks with sceneID; malformed scene YAML fails with path and line", () => {
  const md = "x\n```yaml\nother: 1\n```\n```yaml\nsceneID: \"a\"\nplacement: {\"state\":\"approved\"}\n```\n";
  assert.deepEqual(extractSceneBlocks(md, "p.md").map(b => [b.sceneID, b.line]), [["a", 5]]);
  assert.throws(() => extractSceneBlocks("```yaml\nsceneID: [unclosed\n```\n", "p.md"), /p\.md:1: scene block YAML/);
});

test("AS01-a: registry = approved bindings only; fallback → builtin/alias; later-scope slots excluded", () => withRepo({}, r => {
  const a = Object.fromEntries(dev(r).catalog.assets.map(x => [x.id, x]));
  assert.equal(a.p_hero.use.kind, "asset");
  assert.deepEqual(a.p_hero.use.file, { uri: "assets/p_hero.png", mime: "image/png", bytes: png(64, 64).length,
    sha256: a.p_hero.use.file.sha256, width: 64, height: 64 });
  assert.equal(a.p_hero.use.render.hitArea, null);
  assert.deepEqual(a.p_hero.reveal, { kind: "fact", fact: { kind: "actor-owned", id: "hero" } });
  assert.deepEqual(a.bg_one.use, { kind: "neutral" });
  assert.deepEqual(a.cg_one.use, { kind: "alias", key: "bg_one" });
  assert.deepEqual(a.cg_one.reveal, { kind: "fact", fact: { kind: "scene-read", id: "sc_join" } });
  assert.equal(a.spr_hold, undefined);                     // HOLD
  assert.equal(a.spr_later, undefined);                    // V1 slot not in a V0 compile
  assert.ok(withRepo({}, r2 => dev(r2, { scope: "V1" })).catalog.assets.some(x => x.id === "spr_later"));
}));

test("AS01-a: HOLD / unregistered slot references → dev null + report, release failure", () => withRepo({
  mutateData: c => ({ ...c, enemies: [{ ...c.enemies[0], spriteId: "spr_hold" }], bosses: [{ ...c.bosses[0], spriteId: "spr_nowhere" }] }),
}, r => {
  const out = dev(r);
  assert.equal(out.catalog.enemies[0].spriteId, null);
  assert.equal(out.catalog.bosses[0].spriteId, null);
  assert.deepEqual(out.report.assets.references.map(x => [x.where, x.slot, x.state]).sort(),
    [["bosses.0.spriteId", "spr_nowhere", "unregistered"], ["enemies.0.spriteId", "spr_hold", "hold"]]);
  failsWith(() => compile({ appRoot: r.appRoot, repoRoot: r.repoRoot, profile: "release", scope: "V0" }), /spr_nowhere is unregistered[\s\S]*spr_hold is hold/);
}));

test("AS01-a: required in-scope demand unresolved → release fails; all resolved → release passes", () => {
  withRepo({}, r => failsWith(() => compile({ appRoot: r.appRoot, repoRoot: r.repoRoot, profile: "release", scope: "V0" }), /spr_hold: required V0 demand unresolved/));
  const md = SCENE_MD().replace(/```yaml\nsceneID: "sc_noruntime"[\s\S]*?```\n/, "");
  const delivery = (p) => deliveryFor(p, { patchBinding: { spr_hold: { status: "OMIT_APPROVED", visibilityRef: "public", approvalRef: "fx-omit" } } });
  withRepo({ md, delivery }, r => {
    const out = compile({ appRoot: r.appRoot, repoRoot: r.repoRoot, profile: "release", scope: "V0" });
    assert.equal(out.catalog.profile, "release");
    assert.deepEqual(out.catalog.assets.find(a => a.id === "spr_hold").use, { kind: "omit" });
  });
});

test("AS01-a: unapproved rendition, bad visibilityRef, broken delivery cross-refs, audit mismatch → fail", () => {
  const rejected = { review: { artReview: "PENDING", adoption: "PENDING", evidenceRefs: [], reviewedSourceRefs: [] } };
  withRepo({ delivery: p => deliveryFor(p, { rendition: rejected }) }, r => failsWith(() => dev(r), /not adopted/));
  withRepo({ delivery: p => deliveryFor(p, { patchBinding: { bg_one: { visibilityRef: "everyone" } } }) }, r => failsWith(() => dev(r), /visibilityRef "everyone"/));
  withRepo({ delivery: p => deliveryFor(p, { patchBinding: { bg_one: { assetKey: "bg_two" } } }) }, r => failsWith(() => dev(r), /binding assetKey bg_two/));
  withRepo({ delivery: p => deliveryFor(p, { bindings: [{ demandId: "demand.bg_one", assetKey: "bg_one", status: "OMIT_APPROVED", visibilityRef: "public", approvalRef: "x" }] }) },
    r => failsWith(() => dev(r), /second binding for slot bg_one/));
  withRepo({ delivery: p => { const d = deliveryFor(p); d.extra = true; return d; } }, r => failsWith(() => dev(r), /schema: \$\.extra/));
  withRepo({}, r => { r.write("art/p_hero.png", png(64, 65)); failsWith(() => dev(r), /bytes|sha256|dimensions/); });
  withRepo({ delivery: p => { const d = deliveryFor(p); d.assets[0].file.width = 32; d.assets[0].file.height = 32; d.assets[0].render.cropRect = [0, 0, 32, 32]; return d; } },
    r => failsWith(() => dev(r), /dimensions 64x64 ≠ 32x32/));
  assert.throws(() => visibility("actor:", "w"), /grammar/);
});

test("Q07 / U03-ids: same input → same catalogId; one dialogue char or ENGINE_RULES_VERSION → new catalogId", () => {
  const id1 = withRepo({}, r => dev(r).lock.catalogId);
  assert.equal(withRepo({}, r => dev(r).lock.catalogId), id1);
  assert.notEqual(withRepo({ md: SCENE_MD({ text: "Synthetic linf" }) }, r => dev(r).lock.catalogId), id1);
  assert.notEqual(withRepo({ engine: 2 }, r => dev(r).lock.catalogId), id1);
  const c = parseCatalog(makeCatalog());
  assert.equal(computeCatalogId(c, 1), computeCatalogId({ ...c, catalogId: "other" }, 1));  // catalogId itself is blanked
  assert.throws(() => computeCatalogId(c, 0), /positive integer/);
  assert.notEqual(computeSourceDigest([{ path: "a", sha256: "1" }]), computeSourceDigest([{ path: "a", sha256: "2" }]));
});

test("sources: no directory walking, unsafe paths refused, ENGINE_RULES_VERSION must match constants.ts once present", () => withRepo({}, r => {
  r.write("squad-next/content/sources.json", JSON.stringify({ narrative: [{ path: "../etc/passwd" }], data: [], art: { delivery: null } }));
  failsWith(() => dev(r), /unsafe repo-relative path/);
  r.write("squad-next/content/sources.json", JSON.stringify({ narrative: [], data: [], art: { delivery: null } }));
  r.write("squad-next/src/battle/common/constants.ts", "export const ENGINE_RULES_VERSION = 3;\n");
  failsWith(() => dev(r), /ENGINE_RULES_VERSION 3/);
  r.write("squad-next/src/battle/common/constants.ts", "export const ENGINE_RULES_VERSION = 1;\n");
  assert.equal(dev(r).catalog.scenes.length, 0);
}));

test("delivery validator agrees with the real art handoff schema on the real manifest (metadata only)", () => {
  const root = resolve(import.meta.dirname, "../../../..");
  const schema = JSON.parse(readFileSync(resolve(root, "squad/work/base-remaster/ART-HANDOFF-SCHEMA.json"), "utf8"));
  const delivery = JSON.parse(readFileSync(resolve(root, "squad/art-concepts/ART-DELIVERY.json"), "utf8"));
  assert.deepEqual(validateJsonSchema(schema, delivery), []);
  const bad = structuredClone(delivery);
  bad.extra = 1;
  if (bad.bindings[0]) { bad.bindings[0].status = "APPROVED_ASSET"; delete bad.bindings[0].assetId; }
  assert.ok(validateJsonSchema(schema, bad).length >= 2);
});

test("asset audit reads PNG/WebP/JPEG dimensions from headers only", () => {
  assert.deepEqual(imageHeader(png(7, 9)), { mime: "image/png", width: 7, height: 9 });
  const vp8x = Buffer.alloc(30); vp8x.write("RIFF", 0, "ascii"); vp8x.write("WEBP", 8, "ascii"); vp8x.write("VP8X", 12, "ascii");
  vp8x.writeUIntLE(99, 24, 3); vp8x.writeUIntLE(49, 27, 3);
  assert.deepEqual(imageHeader(vp8x), { mime: "image/webp", width: 100, height: 50 });
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x20, 0x00, 0x40, 0x03, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(imageHeader(jpg), { mime: "image/jpeg", width: 64, height: 32 });
  assert.equal(imageHeader(Buffer.from("not an image")), null);
});

test("errors: a dangling reference names where it is used and its source (DIP-01 §6)", () => withRepo({
  delivery: p => deliveryFor(p, { patchBinding: { p_hero: { visibilityRef: "actor:ghost" } } }),
}, r => failsWith(() => dev(r), /actor reference: ghost; used at assets\.\d+\.reveal\.fact\.id \(source art\/DELIVERY\.json#demand\.p_hero\)/)));
