// U03-block — DIP-01 §2: approved narrative scene blocks with a `runtime:` section → SceneDef drafts.
// Natural-language fields (condition/event/variants prose) are never interpreted. Dialogue text is copied
// verbatim (only leading/trailing whitespace trimmed); nothing is truncated (VN02).
import { parse as parseYaml } from "yaml";
import { CompileError } from "./files.mjs";

const FENCE = /^```ya?ml[ \t]*\r?\n([\s\S]*?)^```[ \t]*$/gm;

/** Fenced ```yaml blocks that carry a `sceneID` key. A block that looks like a scene but does not parse fails. */
export function extractSceneBlocks(markdown, path) {
  const out = [];
  for (const m of markdown.matchAll(FENCE)) {
    const body = m[1];
    if (!/^sceneID\s*:/m.test(body)) continue;
    const line = markdown.slice(0, m.index).split("\n").length;
    let doc;
    try { doc = parseYaml(body); } catch (e) { throw new CompileError(`${path}:${line}: scene block YAML: ${e.message}`); }
    if (!doc || typeof doc !== "object" || typeof doc.sceneID !== "string") throw new CompileError(`${path}:${line}: scene block without a string sceneID`);
    out.push({ sceneID: doc.sceneID, block: doc, path, line });
  }
  return out;
}

/** placement may be a mapping or a JSON string (DIP-01 §4-2) */
export function placementOf(block) {
  const p = block.placement;
  if (p && typeof p === "object") return p;
  if (typeof p === "string") { try { return JSON.parse(p); } catch { /* fall through */ } }
  return null;
}
export const isApproved = (block) => placementOf(block)?.state === "approved";

const RESERVED_WHO = new Set(["center", "emphasis", "countdown"]);

/** lines[] → wait steps. speakers: who → speakerId; portraitOf: speakerId → default portrait slot | null */
export function linesToSteps(lines, { speakers, portraitOf }, where) {
  if (!Array.isArray(lines) || lines.length === 0) throw new CompileError(`${where}: body lines must be a non-empty array`);
  return lines.map((l, i) => {
    if (!l || typeof l !== "object" || typeof l.who !== "string" || typeof l.text !== "string")
      throw new CompileError(`${where}.lines[${i}]: needs who and text strings`);
    const text = l.text.trim();
    if (text.length === 0) throw new CompileError(`${where}.lines[${i}]: blank text`);
    if (text.length > 4000) throw new CompileError(`${where}.lines[${i}]: text longer than 4000 (never truncated)`);
    const who = l.who.trim();
    if (who === "narr") return { kind: "narrate", text };
    const head = who.split(/[:.]/)[0];
    if (RESERVED_WHO.has(head)) throw new CompileError(`${where}.lines[${i}]: who "${who}" must be expressed with runtime.steps`);
    const speakerId = speakers[who] ?? who;
    return { kind: "say", speakerId, portraitId: portraitOf(speakerId), expression: typeof l.expr === "string" ? l.expr : null, text };
  });
}

function insertSteps(base, extra, where) {
  const byAt = new Map();
  for (const [i, e] of extra.entries()) {
    if (!e || typeof e !== "object" || !Number.isInteger(e.at) || !e.step || typeof e.step !== "object")
      throw new CompileError(`${where}.steps[${i}]: needs integer at and a step`);
    const at = e.at === -1 ? base.length : e.at;
    if (at < 0 || at > base.length) throw new CompileError(`${where}.steps[${i}]: at ${e.at} outside 0..${base.length} or -1`);
    if (!byAt.has(at)) byAt.set(at, []);
    byAt.get(at).push(e.step);
  }
  const out = [];
  for (let i = 0; i <= base.length; i++) { out.push(...(byAt.get(i) ?? [])); if (i < base.length) out.push(base[i]); }
  return out;
}

const FIELDS = ["system", "tag", "trigger", "condition", "startGuard", "required", "repeat", "latePolicy", "skipPolicy",
  "allowFormalReread", "approvalRef"];

/** block → SceneDef draft (validated later by parseCatalog). ctx: {speakers(default), portraitOf, actorIds} */
export function toSceneDef(entry, ctx) {
  const { block, path, sceneID } = entry;
  const rt = block.runtime;
  const where = `${path}#${sceneID}`;
  if (!rt || typeof rt !== "object") throw new CompileError(`${where}: runtime block missing`);
  for (const f of FIELDS) if (rt[f] === undefined) throw new CompileError(`${where}: runtime.${f} missing`);
  const speakers = { ...(rt.speakers ?? {}) };
  const variantsIn = rt.variants ?? [{ id: "main", when: { kind: "always" }, body: "lines" }];
  if (!Array.isArray(variantsIn) || variantsIn.length === 0) throw new CompileError(`${where}: runtime.variants must be a non-empty list`);
  const extra = rt.steps ?? [];
  if (!Array.isArray(extra)) throw new CompileError(`${where}: runtime.steps must be a list`);
  const variants = variantsIn.map((v, i) => {
    const body = v?.body ?? "lines";
    if (typeof body !== "string" || !Array.isArray(block[body])) throw new CompileError(`${where}: variants[${i}].body "${body}" is not a lines field of the block`);
    const base = linesToSteps(block[body], { speakers, portraitOf: ctx.portraitOf }, `${where}.${body}`);
    return { id: v.id, when: v.when, steps: insertSteps(base, extra, where) };
  });
  const cast = Array.isArray(block.cast) ? block.cast : [];
  const est = Number.isSafeInteger(block.estimatedReadingSeconds) && block.estimatedReadingSeconds >= 0 ? block.estimatedReadingSeconds : 0;
  return {
    id: sceneID,
    source: { path, anchor: sceneID, approvalRef: String(rt.approvalRef), status: "approved" },
    system: rt.system, tag: rt.tag, trigger: rt.trigger, condition: rt.condition, startGuard: rt.startGuard,
    required: rt.required, repeat: rt.repeat, latePolicy: rt.latePolicy, stale: rt.stale ?? null,
    priority: rt.priority ?? 0, skipPolicy: rt.skipPolicy, allowFormalReread: rt.allowFormalReread,
    castActorIds: cast.filter(id => ctx.actorIds.has(id)),
    variants, recallVariantId: rt.recallVariantId ?? null,
    unlocksCgIds: rt.unlocksCgIds ?? [], estimatedSeconds: est,
  };
}
