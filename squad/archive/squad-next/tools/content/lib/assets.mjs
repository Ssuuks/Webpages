// U03-assets — DIP-01 §4-4, 01 §7: art delivery manifest → runtime asset registry (AssetDef[]).
// Only APPROVED_ASSET (rendition adoption APPROVED ∧ artReview PASS), APPROVED_FALLBACK and OMIT_APPROVED
// bindings enter the registry; HOLD and candidates never do. File facts come from the audit (header/hash).
import { CompileError } from "./files.mjs";
import { validateJsonSchema } from "./json-schema.mjs";
import { auditFile, extOf, rectInside } from "../asset-audit.mjs";

export const SCOPES = ["V0", "V1", "V2", "V3"];
export const scopeLe = (a, b) => SCOPES.indexOf(a) <= SCOPES.indexOf(b);

/** visibilityRef grammar → condition AST (DIP-01 §4-4c) */
export function visibility(ref, where) {
  if (ref === "public") return { kind: "always" };
  const m = /^(scene|actor|stage|feature):(.+)$/.exec(ref ?? "");
  if (!m) throw new CompileError(`${where}: visibilityRef ${JSON.stringify(ref)} outside the grammar public|scene:|actor:|stage:|feature: — [아트 총괄]·[서사 총괄] 확인 요청`);
  const kind = { scene: "scene-read", actor: "actor-owned", stage: "stage-cleared", feature: "feature" }[m[1]];
  return { kind: "fact", fact: { kind, id: m[2] } };
}

const RENDER_KEYS = ["fit", "cropRect", "anchor", "focalPoint", "textSafeArea", "worldSize", "hitArea", "layer", "alpha", "filter"];
const SEMANTIC_KEYS = ["actorId", "sceneId", "regionId", "variant", "expression", "outfit", "pose", "facing", "tier", "state", "level"];
const pick = (src, keys) => Object.fromEntries(keys.map(k => [k, src?.[k] ?? null]));

/**
 * delivery: parsed ART-DELIVERY.json; schema: parsed ART-HANDOFF-SCHEMA.json; scope: "V0".."V3".
 * Returns {assets, copies:[{assetKey, path, uri, sha256}], demands: Map(assetKey → demand), report}.
 */
export function compileAssets(delivery, { schema, scope, deliveryPath, repoRoot }) {
  const errs = validateJsonSchema(schema, delivery);
  if (errs.length) throw new CompileError(`${deliveryPath}: schema: ${errs.slice(0, 5).join("; ")}${errs.length > 5 ? ` (+${errs.length - 5})` : ""}`);
  const uniq = (list, key, what) => {
    const m = new Map();
    for (const x of list) { if (m.has(x[key])) throw new CompileError(`${deliveryPath}: duplicate ${what} ${x[key]}`); m.set(x[key], x); }
    return m;
  };
  const demands = uniq(delivery.demands, "demandId", "demandId");
  const renditions = uniq(delivery.assets, "assetId", "assetId");
  const bySlot = new Map();
  for (const d of delivery.demands) {
    if (bySlot.has(d.assetKey)) throw new CompileError(`${deliveryPath}: two demands for slot ${d.assetKey}`);
    bySlot.set(d.assetKey, d);
  }
  const bound = new Set();
  const assets = [], copies = [];
  const report = { sourceCommit: delivery.sourceCommit, scope, slots: [] };
  for (const b of delivery.bindings) {
    const where = `${deliveryPath}#${b.demandId}`;
    const d = demands.get(b.demandId);
    if (!d) throw new CompileError(`${where}: binding for an unknown demand`);
    if (b.assetKey !== d.assetKey) throw new CompileError(`${where}: binding assetKey ${b.assetKey} ≠ demand ${d.assetKey}`);
    if (bound.has(b.assetKey)) throw new CompileError(`${where}: second binding for slot ${b.assetKey}`);
    bound.add(b.assetKey);
    if (!scopeLe(d.scope, scope)) continue;                       // later slice: not in this registry
    if (b.status === "HOLD") { report.slots.push({ assetKey: b.assetKey, status: "HOLD", required: d.required, scope: d.scope }); continue; }
    let use;
    if (b.status === "APPROVED_ASSET") {
      const r = renditions.get(b.assetId);
      if (!r) throw new CompileError(`${where}: unknown assetId ${b.assetId}`);
      if (r.review.adoption !== "APPROVED" || r.review.artReview !== "PASS")
        throw new CompileError(`${where}: rendition ${b.assetId} not adopted (adoption ${r.review.adoption}, artReview ${r.review.artReview})`);
      const f = auditFile(repoRoot, r.file, where);
      const render = pick(r.render, RENDER_KEYS);
      if (render.cropRect && f.width !== null && !rectInside(render.cropRect, f.width, f.height)) throw new CompileError(`${where}: cropRect outside image`);
      const animation = r.animation ? {
        frames: r.animation.frames.map(x => ({ id: x.id, rect: x.rect, anchor: x.anchor, durationMs: x.durationMs })),
        clips: r.animation.clips.map(c => ({ id: c.id, sequence: c.sequence, loop: c.loop, facing: c.facing ?? null, pose: c.pose ?? null })),
        scale: r.animation.scale ?? null,
      } : null;
      if (animation && f.width !== null) for (const x of animation.frames) if (!rectInside(x.rect, f.width, f.height)) throw new CompileError(`${where}: frame ${x.id} outside image`);
      const uri = `assets/${b.assetKey}.${extOf(r.file.mime)}`;
      use = { kind: "asset", renditionId: r.assetId,
        file: { uri, mime: r.file.mime, bytes: f.bytes, sha256: f.sha256, width: f.width, height: f.height },
        render, animation, semantic: { subjectId: r.semantic.subjectId, ...pick(r.semantic, SEMANTIC_KEYS) } };
      copies.push({ assetKey: b.assetKey, path: r.file.path, uri, sha256: f.sha256 });
    } else if (b.status === "APPROVED_FALLBACK") {
      use = b.fallback.kind === "asset" ? { kind: "alias", key: b.fallback.assetKey } : { kind: b.fallback.kind };
      if (b.fallback.kind === "asset" && !b.fallback.assetKey) throw new CompileError(`${where}: asset fallback without assetKey`);
    } else {
      use = { kind: "omit" };
    }
    const approvalRef = b.approvalRef ?? b.fallback?.approvalRef;
    assets.push({
      id: b.assetKey, kind: d.kind,
      demand: { demandId: d.demandId, scope: d.scope, priority: d.priority, required: d.required },
      use, reveal: visibility(b.visibilityRef, where),
      source: { path: deliveryPath, anchor: d.demandId, approvalRef, status: "approved" },
    });
    report.slots.push({ assetKey: b.assetKey, status: b.status, required: d.required, scope: d.scope });
  }
  // required demands in scope without an approved binding (release gate, DIP-01 §4f)
  const inRegistry = new Set(assets.map(a => a.id));
  report.unresolvedRequired = delivery.demands.filter(d => d.required && scopeLe(d.scope, scope) && !inRegistry.has(d.assetKey))
    .map(d => ({ assetKey: d.assetKey, demandId: d.demandId, scope: d.scope, status: delivery.bindings.find(x => x.demandId === d.demandId)?.status ?? "UNBOUND" }));
  return { assets, copies, bySlot, report };
}
