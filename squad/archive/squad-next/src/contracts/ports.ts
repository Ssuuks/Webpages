/** Platform ports. Domain/battle code never imports these; only app/ and platform/ do.
 * Each port has exactly one production adapter (platform/*) and test fakes live in tests/ only.
 */
import type { AssetDef } from "./catalog.ts";
import type { VisualCue } from "./battle.ts";

/** Single entropy draw at new game (crypto.getRandomValues). The ONLY non-determinism in state. */
export interface EntropyPort { newSaveSeed(): number }

/** Presentation time only (rAF timestamps, animation). Never written to GameState or used in rules. */
export interface FrameClockPort {
  /** schedule one animation frame; returns cancel */
  request(cb: (nowMs: number) => void): () => void;
}

export type VisibilityState = "visible" | "hidden";
export interface LifecyclePort {
  /** visibilitychange/pagehide -> "hidden"; pageshow/visibilitychange -> "visible" */
  onVisibility(cb: (s: VisibilityState) => void): () => void;
}

/** Resolution of a registry slot (DIP-01 §5 resolveAsset). `alias` chains are followed; `via` lists the
 * slots passed. builtin = renderer-drawn presentation without an image. absent = slot id null or not in
 * the registry (dev only: the release check rejects referenced HOLD slots, DD07). */
export type ResolvedAsset =
  | Readonly<{ kind: "image"; slotId: string; def: AssetDef; url: string; via: readonly string[] }>
  | Readonly<{ kind: "builtin"; slotId: string; present: "portrait_text" | "silhouette" | "neutral"; via: readonly string[] }>
  | Readonly<{ kind: "omit"; slotId: string; via: readonly string[] }>
  | Readonly<{ kind: "absent"; slotId: string | null }>;
export interface AssetPort {
  resolve(slotId: string | null): ResolvedAsset;
  /** decode/preload for a scene or stage; failures resolve to fallbacks, never reject the flow */
  preload(ids: readonly string[]): Promise<readonly Readonly<{ id: string; ok: boolean }>[]>;
}

export interface AudioPort {
  unlock(): Promise<void>; // first user gesture
  playCue(cue: VisualCue): void;
  /** audio cue ids (catalog.audioCues): synth symbol or approved audio slot */
  playSound(cueId: string): void;
  setMusic(cueId: string | null): void;
  setMuted(muted: boolean): void;
}

/** Input adapter output per animation frame; the loop samples it once per tick. */
export type InputSample = Readonly<{
  move: Readonly<{ kind: "axis"; value: number }> | Readonly<{ kind: "target"; x: number }> | null;
  /** latched edge: true once per press, cleared when consumed by a tick */
  skill: boolean;
}>;
export interface InputPort { sample(): InputSample; consumeSkill(): void; dispose(): void }
