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

export type ResolvedAsset =
  | Readonly<{ kind: "ready"; def: AssetDef; url: string }>
  | Readonly<{ kind: "fallback"; requestedId: string; def: AssetDef; url: string }>
  /** required usage with no adopted asset or fallback: UI shows the neutral placeholder and the
   * release check fails (DD07). Optional usage resolves to `absent` silently. */
  | Readonly<{ kind: "absent"; requestedId: string | null; required: boolean }>;
export interface AssetPort {
  resolve(id: string | null, fallbackId: string | null, required: boolean): ResolvedAsset;
  /** decode/preload for a scene or stage; failures resolve to fallbacks, never reject the flow */
  preload(ids: readonly string[]): Promise<readonly Readonly<{ id: string; ok: boolean }>[]>;
}

export interface AudioPort {
  unlock(): Promise<void>; // first user gesture
  playCue(cue: VisualCue): void;
  playSound(assetId: string): void;
  setMusic(assetId: string | null): void;
  setMuted(muted: boolean): void;
}

/** Input adapter output per animation frame; the loop samples it once per tick. */
export type InputSample = Readonly<{
  move: Readonly<{ kind: "axis"; value: number }> | Readonly<{ kind: "target"; x: number }> | null;
  /** latched edge: true once per press, cleared when consumed by a tick */
  skill: boolean;
}>;
export interface InputPort { sample(): InputSample; consumeSkill(): void; dispose(): void }
