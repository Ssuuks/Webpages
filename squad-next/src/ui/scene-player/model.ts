// Scene player view model (DIP-09 §3, §4 scene column). Pure: SceneView frame + speaker lookup +
// AssetPort resolution → what each layer shows. No command, no state, no DOM. The previous speaker is
// passed in by the player (it remembers the last say it showed live; a restored frame has none).
import type { Catalog } from "../../contracts/catalog.ts";
import type { ResolvedAsset } from "../../contracts/ports.ts";
import type { SceneView } from "../../contracts/query.ts";
import type { CueStep, PresentationFrame } from "../../contracts/scene.ts";

export type Speaker = Readonly<{ name: string; portraitId: string | null; faceless: boolean }>;
export type SpeakerLookup = (speakerId: string) => Speaker | null;
export type Resolve = (slotId: string | null) => ResolvedAsset;

/** actors and speakers share one id namespace (catalog.ts registry note) */
export function speakerIndex(catalog: Pick<Catalog, "actors" | "speakers">): SpeakerLookup {
  const m = new Map<string, Speaker>();
  for (const a of catalog.actors) m.set(a.id, { name: a.name, portraitId: a.portraitId, faceless: false });
  for (const s of catalog.speakers) m.set(s.id, { name: s.name, portraitId: s.portraitId, faceless: s.faceless });
  return (id) => m.get(id) ?? null;
}

type ImageAsset = Extract<ResolvedAsset, { kind: "image" }>;
/** A full-screen layer (background or CG). */
export type LayerView =
  | Readonly<{ kind: "image"; asset: ImageAsset }>
  | Readonly<{ kind: "solid" }>          // builtin neutral/silhouette/portrait_text, or absent (dev label below)
  | Readonly<{ kind: "empty" }>;         // omit, or no layer in this frame
/** Portrait next to the nameplate. */
export type PortraitView =
  | Readonly<{ kind: "image"; asset: ImageAsset }>
  | Readonly<{ kind: "silhouette" }>
  | Readonly<{ kind: "none" }>;          // faceless, portrait_text, neutral, omit, absent, or no portrait id

export type TextView =
  | Readonly<{ kind: "say"; speakerId: string; name: string; portrait: PortraitView; text: string }>
  | Readonly<{ kind: "narrate" | "center" | "emphasis"; text: string }>
  | Readonly<{ kind: "countdown"; from: number; to: number }>
  | Readonly<{ kind: "choice"; options: readonly Readonly<{ id: string; text: string; big: boolean }>[] }>
  | Readonly<{ kind: "none" }>;

export type PrevSpeaker = Readonly<{ speakerId: string; name: string; portrait: PortraitView }>;

export type SceneModel = Readonly<{
  occurrenceId: string; beat: number; total: number; finished: boolean;
  skippable: boolean; replay: boolean;
  background: LayerView; cg: LayerView;
  fade: PresentationFrame["fade"];
  text: TextView;
  /** shown dimmed when a different speaker spoke last (multi-speaker switch, VN01) */
  previous: PrevSpeaker | null;
  /** tap advances (false while a choice waits or after the last beat) */
  tapAdvances: boolean;
  /** dev evidence: slot ids that resolved absent in this frame */
  missing: readonly string[];
  cues: readonly CueStep[];
}>;

const layer = (r: ResolvedAsset | null, missing: string[]): LayerView => {
  if (r === null) return { kind: "empty" };
  switch (r.kind) {
    case "image": return { kind: "image", asset: r };
    case "builtin": return { kind: "solid" };
    case "omit": return { kind: "empty" };
    case "absent": if (r.slotId !== null) missing.push(r.slotId); return { kind: "solid" };
  }
};
const portrait = (r: ResolvedAsset | null, missing: string[]): PortraitView => {
  if (r === null) return { kind: "none" };
  switch (r.kind) {
    case "image": return { kind: "image", asset: r };
    case "builtin": return r.present === "silhouette" ? { kind: "silhouette" } : { kind: "none" };
    case "omit": return { kind: "none" };
    case "absent": if (r.slotId !== null) missing.push(r.slotId); return { kind: "none" };
  }
};

/** Resolve the speaker of a say step: name + portrait (step.portraitId ?? speaker/actor portraitId). */
export function sayView(step: Readonly<{ speakerId: string; portraitId: string | null; text: string }>, speakers: SpeakerLookup,
  resolve: Resolve, missing: string[] = []): Extract<TextView, { kind: "say" }> {
  const sp = speakers(step.speakerId);
  const name = sp?.name ?? step.speakerId;
  if (sp === null) missing.push(`speaker:${step.speakerId}`);
  const id = sp?.faceless ? null : (step.portraitId ?? sp?.portraitId ?? null);
  return { kind: "say", speakerId: step.speakerId, name, portrait: id === null ? { kind: "none" } : portrait(resolve(id), missing), text: step.text };
}

export function sceneModel(view: SceneView, speakers: SpeakerLookup, resolve: Resolve, previous: PrevSpeaker | null): SceneModel {
  const f = view.frame;
  const missing: string[] = [];
  const background = layer(f.background ? resolve(f.background.assetId) : null, missing);
  const cg = layer(f.cg ? resolve(f.cg.assetId) : null, missing);
  const w = f.wait;
  let text: TextView = { kind: "none" };
  if (w !== null) {
    switch (w.kind) {
      case "say": text = sayView(w, speakers, resolve, missing); break;
      case "narrate": case "center": case "emphasis": text = { kind: w.kind, text: w.text }; break;
      case "countdown": text = { kind: "countdown", from: w.from, to: w.to }; break;
      case "choice": text = { kind: "choice", options: w.options.map(o => ({ id: o.id, text: o.text, big: o.big })) }; break;
    }
  }
  const prev = text.kind === "say" && previous !== null && previous.speakerId !== text.speakerId ? previous : null;
  return {
    occurrenceId: view.occurrenceId, beat: f.beat, total: f.total, finished: f.finished,
    skippable: view.skippable, replay: view.replay,
    background, cg, fade: f.fade, text, previous: prev,
    tapAdvances: !f.finished && text.kind !== "choice",
    missing, cues: f.cues,
  };
}

/** The speaker to remember after showing a frame (null keeps the earlier one). */
export function speakerAfter(m: SceneModel): PrevSpeaker | null {
  return m.text.kind === "say" ? { speakerId: m.text.speakerId, name: m.text.name, portrait: m.text.portrait } : null;
}

/** Countdown numbers shown in order (from → to, step 1 either way). */
export function countdownSeq(from: number, to: number): readonly number[] {
  const out: number[] = [];
  const d = from >= to ? -1 : 1;
  for (let v = from; d < 0 ? v >= to : v <= to; v += d) out.push(v);
  return out;
}

/** Text revealed after `elapsedMs` at `cps` characters per second (code points, never splits a pair). */
export function typed(text: string, elapsedMs: number, cps: number): Readonly<{ shown: string; done: boolean }> {
  const chars = Array.from(text);
  const n = cps <= 0 ? chars.length : Math.min(chars.length, Math.floor((elapsedMs / 1000) * cps));
  return { shown: chars.slice(0, n).join(""), done: n >= chars.length };
}
