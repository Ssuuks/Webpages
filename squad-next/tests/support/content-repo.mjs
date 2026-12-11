// Builds a throwaway repo tree for compiler tests: synthetic narrative MD, data files split from the
// contract fixture, a synthetic art delivery (+ tiny PNG header files) and the real handoff schema.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, copyFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { makeCatalog } from "../fixtures/catalog-fixture.mjs";

const realRepo = resolve(import.meta.dirname, "..", "..", "..");
const sha = (b) => createHash("sha256").update(b).digest("hex");
const blob = (b) => createHash("sha1").update(`blob ${b.length}\0`).update(b).digest("hex");
export const COMMIT = "a".repeat(40);

/** minimal PNG: signature + IHDR (enough for the header audit) + IEND */
export function png(width, height) {
  const ihdr = Buffer.alloc(25);
  ihdr.writeUInt32BE(13, 0); ihdr.write("IHDR", 4, "ascii"); ihdr.writeUInt32BE(width, 8); ihdr.writeUInt32BE(height, 12);
  ihdr[16] = 8; ihdr[17] = 6;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), ihdr,
    Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82])]);
}

export const SCENE_MD = (over = {}) => `# synthetic narrative

\`\`\`yaml
sceneID: "sc_join"
placement: {"state":"${over.state ?? "approved"}","kind":"lifecycle"}
cast: ["hero","cmd"]
estimatedReadingSeconds: 12
lines: [{"who":"hero","text":"  ${over.text ?? "Synthetic line"}  "},{"who":"cmd","text":"Synthetic reply"},{"who":"narr","text":"Synthetic narration"}]
runtime:
  system: scenario
  tag: lifecycle
  trigger: {kind: after-win, stageId: s_one}
  condition: ${over.condition ?? "{kind: fact, fact: {kind: context-outcome, value: win}}"}
  startGuard: {kind: always}
  required: true
  repeat: once
  latePolicy: defer
  stale: null
  priority: 0
  skipPolicy: finish
  allowFormalReread: true
  steps:
    - {at: 0, step: {kind: background, assetId: bg_one}}
  unlocksCgIds: [cg_one]
  approvalRef: "fixture-approval"
\`\`\`

\`\`\`yaml
sceneID: "sc_draft"
placement: {"state":"draft"}
lines: [{"who":"hero","text":"Synthetic draft"}]
runtime: {system: scenario}
\`\`\`

\`\`\`yaml
sceneID: "sc_noruntime"
placement: {"state":"approved"}
lines: [{"who":"hero","text":"Synthetic plain"}]
\`\`\`
`;

export function deliveryFor(pngBytes, over = {}) {
  const p = pngBytes;
  const rendition = { assetId: "fx.p_hero.v1", category: "portrait", owner: "A1",
    sourceRef: { path: "art/src.json", recordId: "r1", commit: COMMIT },
    file: { path: "art/p_hero.png", mime: "image/png", bytes: p.length, sha256: sha(p), gitBlobSha: blob(p), width: 64, height: 64 },
    semantic: { subjectId: "hero", actorId: "hero", expression: "neutral", outfit: "default" },
    render: { fit: "contain", cropRect: [0, 0, 64, 64], anchor: [0.5, 1], filter: "linear" },
    review: { artReview: "PASS", adoption: "APPROVED", evidenceRefs: ["fx"],
      reviewedSourceRefs: [{ path: "art/src.json", recordId: "r1", commit: COMMIT }], approvalRef: "fx-approval" },
    ...(over.rendition ?? {}) };
  const demand = (assetKey, kind, scope = "V0", required = true) => ({ demandId: `demand.${assetKey}`, assetKey, scope, priority: "P0",
    required, kind, subjectId: assetKey, refs: ["fixture"], owner: "A1", status: "READY" });
  return {
    schemaVersion: 1, sourceCommit: COMMIT,
    demands: [demand("p_hero", "portrait"), demand("bg_one", "background", "V0", false), demand("cg_one", "cg"),
      demand("spr_hold", "sprite"), demand("spr_later", "sprite", "V1"), ...(over.demands ?? [])],
    assets: [rendition, ...(over.assets ?? [])],
    bindings: [
      { demandId: "demand.p_hero", assetKey: "p_hero", status: "APPROVED_ASSET", assetId: "fx.p_hero.v1", visibilityRef: "actor:hero", approvalRef: "fx-approval" },
      { demandId: "demand.bg_one", assetKey: "bg_one", status: "APPROVED_FALLBACK", visibilityRef: "public", fallback: { kind: "neutral", approvalRef: "fx-fb" } },
      { demandId: "demand.cg_one", assetKey: "cg_one", status: "APPROVED_FALLBACK", visibilityRef: "scene:sc_join", fallback: { kind: "asset", assetKey: "bg_one", approvalRef: "fx-fb" } },
      { demandId: "demand.spr_hold", assetKey: "spr_hold", status: "HOLD", visibilityRef: null },
      { demandId: "demand.spr_later", assetKey: "spr_later", status: "APPROVED_FALLBACK", visibilityRef: "public", fallback: { kind: "silhouette", approvalRef: "fx-fb" } },
      ...(over.bindings ?? []),
    ].filter(b => !(over.dropBindings ?? []).includes(b.assetKey)).map(b => ({ ...b, ...(over.patchBinding?.[b.assetKey] ?? {}) })),
  };
}

const kebab = (s) => s.replace(/[A-Z]/g, c => "-" + c.toLowerCase());
const SINGLE = new Set(["growth", "dispatch", "townRules", "defenseRules", "endless", "relationship"]);

/** returns {repoRoot, appRoot, write(rel, data), read(rel), cleanup()} */
export function makeContentRepo({ md = SCENE_MD(), mutateData = (c) => c, delivery = deliveryFor, engine = 1 } = {}) {
  const repoRoot = mkdtempSync(join(tmpdir(), "content-repo-"));
  const appRoot = join(repoRoot, "squad-next");
  const write = (rel, data) => { const p = join(repoRoot, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, data); };
  const pngBytes = png(64, 64);
  write("art/p_hero.png", pngBytes);
  const schemaRel = "squad/work/base-remaster/ART-HANDOFF-SCHEMA.json";
  mkdirSync(dirname(join(repoRoot, schemaRel)), { recursive: true });
  copyFileSync(join(realRepo, schemaRel), join(repoRoot, schemaRel));
  write("lore/a.md", md);
  write("art/DELIVERY.json", JSON.stringify(delivery(pngBytes), null, 1));
  const c = mutateData(makeCatalog());
  const dataPaths = [];
  for (const [k, v] of Object.entries(c)) {
    if (["schemaVersion", "catalogId", "sourceDigest", "profile", "assets", "scenes"].includes(k)) continue;
    if (SINGLE.has(k) && v === null) continue;
    const rel = `squad-next/content/data/${kebab(k)}.json`;
    write(rel, JSON.stringify({ records: SINGLE.has(k) ? [v] : v }));
    dataPaths.push({ path: rel });
  }
  write("squad-next/content/engine-rules-version.json", JSON.stringify({ engineRulesVersion: engine }));
  write("squad-next/content/sources.json", JSON.stringify({ narrative: [{ path: "lore/a.md" }], data: dataPaths, art: { delivery: "art/DELIVERY.json" } }));
  return { repoRoot, appRoot, write, read: (rel) => readFileSync(join(repoRoot, rel), "utf8"),
    cleanup: () => rmSync(repoRoot, { recursive: true, force: true }) };
}
