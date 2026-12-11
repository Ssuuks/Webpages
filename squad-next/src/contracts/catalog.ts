import { parseCondition, factsOf } from "./condition.ts";
import type { Condition } from "./condition.ts";

/** Compiler must derive this from approved owner sources, not trust a self-asserted label. */
export type SourceRef = Readonly<{
  path: string; anchor: string; approvalRef: string; status: "approved";
}>;
export type GateKind = "add" | "mul" | "div";
export type AssetKind = "portrait" | "cg" | "background" | "sound";
export type AssetDef = Readonly<{
  id: string; kind: AssetKind; path: string; source: SourceRef;
}>;
export type ActorDef = Readonly<{
  id: string; name: string; portraitId: string | null; kitId: string | null; source: SourceRef;
}>;
export type StageDef = Readonly<{
  id: string; cycle: number; world: string; localIndex: number;
  encounterId: string; unlock: Condition; allowedGates: readonly GateKind[];
  winMilestones: readonly string[]; winActorGrants: readonly string[]; source: SourceRef;
}>;
export type SceneTrigger =
  | Readonly<{ kind: "before-stage" | "after-win"; stageId: string }>
  | Readonly<{ kind: "milestone"; id: string }>
  | Readonly<{ kind: "manual" }>;
export type SceneStep =
  | Readonly<{ kind: "say"; actorId: string; portraitId?: string; text: string }>
  | Readonly<{ kind: "narrate" | "center" | "emphasis"; text: string }>
  | Readonly<{ kind: "cg" | "background" | "sound"; assetId: string; fallbackId?: string }>
  | Readonly<{ kind: "fade"; durationMs: number }>
  | Readonly<{ kind: "choice"; options: readonly Readonly<{ id: string; text: string }>[] }>;
export type SceneDef = Readonly<{
  id: string; source: SourceRef; system: "scenario" | "daily" | "camp" | "bond";
  trigger: SceneTrigger; condition: Condition; required: boolean;
  repeat: "once" | "repeat"; latePolicy: "defer" | "recall" | "omit";
  priority: number; steps: readonly SceneStep[];
}>;
export type Catalog = Readonly<{
  catalogId: string; rulesId: string; sourceDigest: string;
  actors: readonly ActorDef[]; assets: readonly AssetDef[];
  stages: readonly StageDef[]; scenes: readonly SceneDef[];
  milestoneIds: readonly string[];
}>;

// Small V0 boundary parser; extend only with an approved field and tests.
type Obj = Record<string, unknown>;
function obj(v: unknown): Obj {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new TypeError("object required");
  return v as Obj;
}
function shape(v: unknown, fields: readonly string[]): Obj {
  const o = obj(v);
  if (Object.keys(o).some(k => !fields.includes(k))) throw new TypeError("unexpected field");
  return o;
}
function str(v: unknown): string {
  if (typeof v !== "string" || !v.trim()) throw new TypeError("nonempty string required");
  return v;
}
function integer(v: unknown, min = 0): number {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min) throw new TypeError("integer required");
  return v;
}
function bool(v: unknown): boolean {
  if (typeof v !== "boolean") throw new TypeError("boolean required");
  return v;
}
function one<T extends string>(v: unknown, allowed: readonly T[]): T {
  if (typeof v !== "string" || !allowed.includes(v as T)) throw new TypeError("invalid enum");
  return v as T;
}
function list<T>(v: unknown, parse: (v: unknown) => T, min = 0): T[] {
  if (!Array.isArray(v) || v.length < min) throw new TypeError("invalid array");
  return v.map(parse);
}
function unique<T>(items: readonly T[], key: (v: T) => string): void {
  const seen = new Set<string>();
  for (const item of items) {
    const id = key(item);
    if (seen.has(id)) throw new TypeError("duplicate: " + id);
    seen.add(id);
  }
}
function relativePath(v: unknown): string {
  const path = str(v);
  if (path.startsWith("/") || path.includes("\\") || /[:?#%]/.test(path) ||
      path.split("/").some(p => p === "" || p === "." || p === "..")) {
    throw new TypeError("unsafe relative path");
  }
  return path;
}
function source(v: unknown): SourceRef {
  const o = shape(v, ["path", "anchor", "approvalRef", "status"]);
  return { path: relativePath(o.path), anchor: str(o.anchor),
    approvalRef: str(o.approvalRef), status: one(o.status, ["approved"]) };
}
function asset(v: unknown): AssetDef {
  const o = shape(v, ["id", "kind", "path", "source"]);
  return { id: str(o.id), kind: one(o.kind, ["portrait", "cg", "background", "sound"]),
    path: relativePath(o.path), source: source(o.source) };
}
function actor(v: unknown): ActorDef {
  const o = shape(v, ["id", "name", "portraitId", "kitId", "source"]);
  return { id: str(o.id), name: str(o.name),
    portraitId: o.portraitId === null ? null : str(o.portraitId),
    kitId: o.kitId === null ? null : str(o.kitId), source: source(o.source) };
}
function stage(v: unknown): StageDef {
  const o = shape(v, ["id", "cycle", "world", "localIndex", "encounterId", "unlock",
    "allowedGates", "winMilestones", "winActorGrants", "source"]);
  const allowedGates = list(o.allowedGates, x => one(x, ["add", "mul", "div"] as const), 1);
  const winMilestones = list(o.winMilestones, str);
  const winActorGrants = list(o.winActorGrants, str);
  unique(allowedGates, x => x); unique(winMilestones, x => x); unique(winActorGrants, x => x);
  return { id: str(o.id), cycle: integer(o.cycle, 1), world: str(o.world),
    localIndex: integer(o.localIndex, 1), encounterId: str(o.encounterId),
    unlock: parseCondition(o.unlock), allowedGates, winMilestones, winActorGrants,
    source: source(o.source) };
}
function trigger(v: unknown): SceneTrigger {
  const o = obj(v);
  switch (o.kind) {
    case "before-stage": case "after-win":
      shape(o, ["kind", "stageId"]); return { kind: o.kind, stageId: str(o.stageId) };
    case "milestone":
      shape(o, ["kind", "id"]); return { kind: "milestone", id: str(o.id) };
    case "manual": shape(o, ["kind"]); return { kind: "manual" };
    default: throw new TypeError("unknown scene trigger");
  }
}
function step(v: unknown): SceneStep {
  const o = obj(v);
  switch (o.kind) {
    case "say":
      shape(o, ["kind", "actorId", "portraitId", "text"]);
      return { kind: "say", actorId: str(o.actorId), text: str(o.text),
        ...(o.portraitId === undefined ? {} : { portraitId: str(o.portraitId) }) };
    case "narrate": case "center": case "emphasis":
      shape(o, ["kind", "text"]); return { kind: o.kind, text: str(o.text) };
    case "cg": case "background": case "sound":
      shape(o, ["kind", "assetId", "fallbackId"]);
      return { kind: o.kind, assetId: str(o.assetId),
        ...(o.fallbackId === undefined ? {} : { fallbackId: str(o.fallbackId) }) };
    case "fade":
      shape(o, ["kind", "durationMs"]); return { kind: "fade", durationMs: integer(o.durationMs) };
    case "choice": {
      shape(o, ["kind", "options"]);
      const options = list(o.options, v => {
        const opt = shape(v, ["id", "text"]); return { id: str(opt.id), text: str(opt.text) };
      }, 2);
      unique(options, opt => opt.id);
      return { kind: "choice", options };
    }
    default: throw new TypeError("unknown scene step");
  }
}
function scene(v: unknown): SceneDef {
  const o = shape(v, ["id", "source", "system", "trigger", "condition",
    "required", "repeat", "latePolicy", "priority", "steps"]);
  return { id: str(o.id), source: source(o.source),
    system: one(o.system, ["scenario", "daily", "camp", "bond"]),
    trigger: trigger(o.trigger), condition: parseCondition(o.condition),
    required: bool(o.required), repeat: one(o.repeat, ["once", "repeat"]),
    latePolicy: one(o.latePolicy, ["defer", "recall", "omit"]),
    priority: integer(o.priority), steps: list(o.steps, step, 1) };
}
function freeze<T>(v: T): T {
  if (v && typeof v === "object") {
    for (const child of Object.values(v)) freeze(child);
    Object.freeze(v);
  }
  return v;
}

/** Validates V0 JSON structure and references. Does not itself prove source approval or file existence. */
export function parseCatalog(v: unknown): Catalog {
  const o = shape(v, ["catalogId", "rulesId", "sourceDigest", "actors", "assets",
    "stages", "scenes", "milestoneIds"]);
  const c: Catalog = { catalogId: str(o.catalogId), rulesId: str(o.rulesId),
    sourceDigest: str(o.sourceDigest), actors: list(o.actors, actor), assets: list(o.assets, asset),
    stages: list(o.stages, stage, 1), scenes: list(o.scenes, scene), milestoneIds: list(o.milestoneIds, str) };
  unique(c.actors, a => a.id); unique(c.assets, a => a.id); unique(c.stages, s => s.id);
  unique(c.scenes, s => s.id); unique(c.milestoneIds, id => id);
  unique(c.stages, s => JSON.stringify([s.cycle, s.world, s.localIndex]));
  const actors = new Map(c.actors.map(a => [a.id, a]));
  const assets = new Map(c.assets.map(a => [a.id, a]));
  const stages = new Set(c.stages.map(s => s.id));
  const scenes = new Set(c.scenes.map(s => s.id));
  const milestones = new Set(c.milestoneIds);
  const assetRef = (id: string, kind: AssetKind) => {
    if (assets.get(id)?.kind !== kind) throw new TypeError("asset reference: " + id);
  };
  const factRefs = (condition: Condition) => {
    for (const f of factsOf(condition)) {
      const set = f.kind === "stage-cleared" ? stages : f.kind === "scene-read" ? scenes :
        f.kind === "milestone" ? milestones : actors;
      if (!set.has(f.id)) throw new TypeError("fact reference: " + f.id);
    }
  };
  for (const a of c.actors) if (a.portraitId !== null) assetRef(a.portraitId, "portrait");
  for (const s of c.stages) {
    factRefs(s.unlock);
    for (const id of s.winActorGrants) if (!actors.get(id)?.kitId) throw new TypeError("grant reference: " + id);
    for (const id of s.winMilestones) if (!milestones.has(id)) throw new TypeError("milestone reference: " + id);
  }
  for (const s of c.scenes) {
    factRefs(s.condition);
    if (s.trigger.kind === "before-stage" || s.trigger.kind === "after-win") {
      if (!stages.has(s.trigger.stageId)) throw new TypeError("stage reference: " + s.trigger.stageId);
    } else if (s.trigger.kind === "milestone" && !milestones.has(s.trigger.id)) {
      throw new TypeError("milestone reference: " + s.trigger.id);
    }
    for (const step of s.steps) {
      if (step.kind === "say") {
        if (!actors.has(step.actorId)) throw new TypeError("actor reference: " + step.actorId);
        if (step.portraitId !== undefined) assetRef(step.portraitId, "portrait");
      } else if (step.kind === "cg" || step.kind === "background" || step.kind === "sound") {
        assetRef(step.assetId, step.kind);
        if (step.fallbackId !== undefined) {
          if (step.assetId === step.fallbackId) throw new TypeError("self fallback");
          assetRef(step.fallbackId, step.kind);
        }
      }
    }
  }
  return freeze(c);
}
