// DIP-01 §4 content compiler (Node only, never bundled).
//   node --experimental-strip-types tools/content/compile.mjs --profile dev|release --scope V0..V3 [--check]
// write: public/catalog.json, content/catalog.lock.json, content/build/asset-report.json
// check: recompute and compare with the written files (exit 1 + summary on any difference — Q07 stale build)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { parseCatalog } from "../../src/contracts/catalog.ts";
import { CompileError, readRepo, safeRel, sha256 } from "./lib/files.mjs";
import { extractSceneBlocks, isApproved, placementOf, toSceneDef } from "./lib/runtime-block.mjs";
import { compileAssets, scopeLe, SCOPES } from "./lib/assets.mjs";
import { resolveSlotRefs } from "./lib/refs.mjs";
import { canonicalJson, computeCatalogId, computeSourceDigest } from "./lib/ids.mjs";

export { CompileError };
const SINGLETONS = new Set(["growth", "dispatch", "townRules", "defenseRules", "endless", "relationship"]);
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const SCHEMA_PATH = "squad/work/base-remaster/ART-HANDOFF-SCHEMA.json";

/** ENGINE_RULES_VERSION from content/engine-rules-version.json; must equal battle/common/constants.ts once it exists */
export function engineRulesVersion(appRoot) {
  const j = JSON.parse(readFileSync(join(appRoot, "content", "engine-rules-version.json"), "utf8"));
  const v = j.engineRulesVersion;
  if (!Number.isSafeInteger(v) || v < 1) throw new CompileError("content/engine-rules-version.json: engineRulesVersion must be a positive integer");
  const constants = join(appRoot, "src", "battle", "common", "constants.ts");
  let note = null;
  if (existsSync(constants)) {
    const m = /export\s+const\s+ENGINE_RULES_VERSION\s*=\s*(\d+)/.exec(readFileSync(constants, "utf8"));
    if (!m) throw new CompileError("src/battle/common/constants.ts: ENGINE_RULES_VERSION not found");
    if (Number(m[1]) !== v) throw new CompileError(`ENGINE_RULES_VERSION ${m[1]} (constants.ts) ≠ ${v} (content/engine-rules-version.json)`);
  } else note = "src/battle/common/constants.ts not present yet (V0-05) — version taken from content/engine-rules-version.json";
  return { version: v, note };
}

/** source info for a parseCatalog error path like "stages.0.par" */
function withSource(message, draft) {
  const m = /^([A-Za-z]+)\.(\d+)\b/.exec(message);
  const rec = m ? draft[m[1]]?.[Number(m[2])] : null;
  const s = rec?.source;
  if (s) return `${message} (source ${s.path}#${s.anchor})`;
  // dangling cross reference ("actor reference: mungchi"): name where the id is used
  const ref = /^[\w:]+ reference: (\S+)$/.exec(message);
  if (!ref) return message;
  const hits = [];
  const walk = (v, path, src) => {
    if (hits.length >= 5) return;
    if (v === ref[1]) { hits.push(src ? `${path} (source ${src.path}#${src.anchor})` : path); return; }
    if (v && typeof v === "object") {
      const own = v.source && typeof v.source.path === "string" ? v.source : src;
      for (const [k, x] of Object.entries(v)) if (k !== "source") walk(x, path ? `${path}.${k}` : k, own);
    }
  };
  walk(draft, "", null);
  return hits.length ? `${message}; used at ${hits.join(", ")}` : message;
}

export function compile({ appRoot, repoRoot = resolve(appRoot, "../../.."), profile, scope, sourcesFile = "content/sources.json" }) {
  if (!["dev", "release"].includes(profile)) throw new CompileError(`--profile must be dev|release`);
  if (!SCOPES.includes(scope)) throw new CompileError(`--scope must be one of ${SCOPES.join("|")}`);
  const warnings = [];
  // 1 sources
  const sourcesText = readFileSync(join(appRoot, sourcesFile), "utf8");
  const sources = JSON.parse(sourcesText);
  const list = (k) => { const a = sources[k]; if (!Array.isArray(a)) throw new CompileError(`sources.json: ${k} must be a list`); return a.map(x => safeRel(x.path, `sources.${k}`)); };
  const narrativePaths = list("narrative"), dataPaths = list("data");
  const deliveryPath = sources.art?.delivery === null ? null : safeRel(sources.art?.delivery, "sources.art.delivery");
  const files = [];
  const read = (p, what) => { const buf = readRepo(repoRoot, p, what); files.push({ path: p, sha256: sha256(buf) }); return buf; };
  files.push({ path: `squad-next/${sourcesFile}`, sha256: sha256(Buffer.from(sourcesText)) });
  const erv = engineRulesVersion(appRoot);
  if (erv.note) warnings.push(erv.note);

  // 2 narrative
  const skipped = [], withoutRuntime = [], toCompile = [], seen = new Map();
  for (const p of narrativePaths) {
    for (const e of extractSceneBlocks(read(p, "narrative").toString("utf8"), p)) {
      if (!isApproved(e.block)) { skipped.push({ sceneID: e.sceneID, path: p, state: placementOf(e.block)?.state ?? null }); continue; }
      if (seen.has(e.sceneID)) throw new CompileError(`duplicate sceneID ${e.sceneID}: ${seen.get(e.sceneID)} and ${p}`);
      seen.set(e.sceneID, p);
      if (!e.block.runtime) { withoutRuntime.push({ sceneID: e.sceneID, path: p }); continue; }
      toCompile.push(e);
    }
  }
  // 3 data
  const sections = {};
  for (const p of dataPaths) {
    const j = JSON.parse(read(p, "data").toString("utf8"));
    const section = j.section ?? camel(basename(p).split(".")[0]);
    if (!Array.isArray(j.records)) throw new CompileError(`${p}: records must be a list`);
    (sections[section] ??= []).push(...j.records);
  }
  for (const s of SINGLETONS) if (s in sections) {
    if (sections[s].length !== 1) throw new CompileError(`data section ${s} needs exactly one record (got ${sections[s].length})`);
    sections[s] = sections[s][0];
  }
  // 4 assets
  let assetOut = { assets: [], copies: [], bySlot: new Map(), report: { sourceCommit: null, scope, slots: [], unresolvedRequired: [] } };
  if (deliveryPath) {
    const delivery = JSON.parse(read(deliveryPath, "art.delivery").toString("utf8"));
    const schema = JSON.parse(readRepo(repoRoot, SCHEMA_PATH, "art schema").toString("utf8"));
    assetOut = compileAssets(delivery, { schema, scope, deliveryPath, repoRoot });
  }
  // scenes (need actor/speaker defs for speaker portraits and cast)
  const actors = sections.actors ?? [], speakers = sections.speakers ?? [];
  const portraits = new Map([...actors, ...speakers].map(a => [a.id, a.portraitId ?? null]));
  const ctx = { portraitOf: (id) => portraits.get(id) ?? null, actorIds: new Set(actors.map(a => a.id)) };
  const scenes = toCompile.map(e => toSceneDef(e, ctx));
  if (scenes.length) (sections.scenes ??= []).push(...scenes);
  const sourceDigest = computeSourceDigest(files);
  const draft = structuredClone({ schemaVersion: 1, catalogId: "pending", sourceDigest, profile, ...sections, assets: assetOut.assets });
  // 4e slot references
  const registry = new Set(assetOut.assets.map(a => a.id));
  const refs = resolveSlotRefs(draft, { registry, bySlot: assetOut.bySlot, scopeOk: (s) => scopeLe(s, scope) });
  const problems = [];
  if (profile === "release") for (const r of refs) problems.push(`${r.where}: slot ${r.slot} is ${r.state} (release)`);
  // 6 parse
  let catalog;
  try { catalog = parseCatalog(draft); } catch (e) { throw new CompileError(withSource(String(e.message ?? e), draft)); }
  // 7 compiler-only checks
  if (profile === "release") {
    const prov = [];
    const visit = (v, at) => { if (Array.isArray(v)) v.forEach((x, i) => visit(x, `${at}.${i}`));
      else if (v && typeof v === "object") { if (v.status === "provisional" && "approvalRef" in v) prov.push(at); else for (const [k, x] of Object.entries(v)) visit(x, `${at}.${k}`); } };
    visit(catalog, "catalog");
    for (const p of prov) problems.push(`${p}: provisional source in release`);
    const requiredIds = new Set(catalog.scenes.filter(s => s.required).map(s => s.id));
    for (const w of withoutRuntime) problems.push(`${w.path}#${w.sceneID}: approved scene without runtime block (release)`);
    void requiredIds;
    for (const u of assetOut.report.unresolvedRequired) problems.push(`asset ${u.assetKey}: required ${u.scope} demand unresolved (${u.status})`);
  }
  for (const r of catalog.grantRules) {
    const sets = [];
    const walk = (c) => { if (!c || typeof c !== "object") return; if (c.kind === "fact" && c.fact.kind === "stage-set-complete") sets.push(c.fact.id); for (const x of Object.values(c)) walk(x); };
    walk(r.when);
    for (const id of sets) if (catalog.stageSets.find(s => s.id === id)?.complete === false) warnings.push(`grant rule ${r.id}: stage-set ${id} is complete=false (never grants, I09)`);
  }
  if (problems.length) throw new CompileError(problems.join("\n"));
  // 8 ids
  const catalogId = computeCatalogId(catalog, erv.version);
  const final = { ...catalog, catalogId };
  parseCatalog(final);
  const report = {
    profile, scope, catalogId,
    narrative: { compiled: scenes.map(s => s.id), approvedWithoutRuntime: withoutRuntime, skippedNotApproved: skipped.length },
    assets: { ...assetOut.report, references: refs },
    warnings,
  };
  const lock = {
    catalogId, sourceDigest, engineRulesVersion: erv.version, profile, scope, files,
    assets: assetOut.copies,
    summary: { scenes: scenes.length, approvedWithoutRuntime: withoutRuntime.length, assets: assetOut.assets.length,
      slotRefsNulled: refs.length, unresolvedRequired: assetOut.report.unresolvedRequired.length, warnings: warnings.length },
  };
  return {
    catalog: final,
    outputs: {
      "public/catalog.json": canonicalJson(final) + "\n",
      "content/catalog.lock.json": JSON.stringify(lock, null, 2) + "\n",
      "content/build/asset-report.json": JSON.stringify(report, null, 2) + "\n",
    },
    lock, report,
  };
}

/** write or check. Returns {ok, messages}. check compares only against outputs of the same profile/scope. */
export function run({ appRoot, repoRoot, profile, scope, check }) {
  const r = compile({ appRoot, repoRoot, profile, scope });
  const messages = [];
  if (!check) {
    for (const [rel, text] of Object.entries(r.outputs)) { const p = join(appRoot, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); }
    messages.push(`wrote ${Object.keys(r.outputs).join(", ")} — ${r.lock.catalogId}`);
    return { ok: true, messages, result: r };
  }
  const lockPath = join(appRoot, "content/catalog.lock.json");
  const lock = existsSync(lockPath) ? JSON.parse(readFileSync(lockPath, "utf8")) : null;
  if (lock && (lock.profile !== profile || lock.scope !== scope)) {
    messages.push(`check: committed outputs are ${lock.profile}/${lock.scope}; ${profile}/${scope} compiled and validated without comparison`);
    return { ok: true, messages, result: r };
  }
  let ok = true;
  for (const [rel, text] of Object.entries(r.outputs)) {
    if (rel.startsWith("content/build/")) continue;                 // report is informative
    const p = join(appRoot, rel);
    const cur = existsSync(p) ? readFileSync(p, "utf8") : null;
    if (cur !== text) { ok = false; messages.push(`stale: ${rel} differs from a fresh compile${cur === null ? " (missing)" : ""}`); }
  }
  if (!ok && lock && lock.catalogId !== r.lock.catalogId) messages.push(`catalogId ${lock.catalogId} → ${r.lock.catalogId}`);
  if (!ok && lock) for (const f of r.lock.files) {
    const old = lock.files.find(x => x.path === f.path);
    if (!old) messages.push(`  new source ${f.path}`); else if (old.sha256 !== f.sha256) messages.push(`  changed source ${f.path}`);
  }
  if (ok) messages.push(`check: up to date — ${r.lock.catalogId}`);
  return { ok, messages, result: r };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
  try {
    const out = run({ appRoot, profile: opt("--profile") ?? "dev", scope: opt("--scope") ?? "V0", check: args.includes("--check") });
    for (const m of out.messages) (out.ok ? console.log : console.error)(m);
    const rep = out.result.report;
    if (rep.narrative.approvedWithoutRuntime.length)
      console.log(`approved-without-runtime: ${rep.narrative.approvedWithoutRuntime.map(x => x.sceneID).join(", ")}`);
    if (rep.assets.references.length) console.log(`slot references nulled (dev): ${rep.assets.references.length}`);
    for (const w of rep.warnings) console.log(`warning: ${w}`);
    process.exit(out.ok ? 0 : 1);
  } catch (e) {
    console.error(e instanceof CompileError ? `compile failed: ${e.message}` : e);
    process.exit(1);
  }
}
