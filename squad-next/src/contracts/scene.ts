/** EV/VN presentation contract. A variant's steps are grouped into beats: zero or more instant
 * steps followed by exactly one wait step. Trailing instant steps form a final beat with no wait.
 * The persisted cursor (`Active.scene.beat`) is a beat index; beat === beats.length means finished.
 * frameAt() is pure, so resume/replay renders the same frame from (steps, beat) without history.
 * One-shot cues (sound, fx) are emitted only when a beat is entered live, never on restore.
 */
import type { SceneStep } from "./catalog.ts";
import type { DeepReadonly } from "./schema.ts";

type Step = DeepReadonly<SceneStep>;
export const WAIT_KINDS = ["say", "narrate", "center", "emphasis", "countdown", "choice"] as const;
export type WaitStep = Extract<Step, { kind: (typeof WAIT_KINDS)[number] }>;
export type CueStep = Extract<Step, { kind: "sound" | "fx" }>;
const isWait = (s: Step): s is WaitStep => (WAIT_KINDS as readonly string[]).includes(s.kind);

export type Beat = Readonly<{ start: number; end: number; wait: number | null }>;
export function beatsOf(steps: readonly Step[]): readonly Beat[] {
  const out: Beat[] = [];
  let start = 0;
  steps.forEach((s, i) => {
    if (isWait(s)) { out.push({ start, end: i + 1, wait: i }); start = i + 1; }
  });
  if (start < steps.length) out.push({ start, end: steps.length, wait: null });
  return out;
}

/** slot id (registry entry); fallbacks are resolved by AssetPort from the registry entry */
export type VisualRef = Readonly<{ assetId: string }>;
export type PresentationFrame = Readonly<{
  beat: number; total: number; finished: boolean;
  background: VisualRef | null; cg: VisualRef | null; music: string | null;
  fade: "black" | "white" | "clear";
  wait: WaitStep | null;
  /** cues of THIS beat (play only when entered live) */
  cues: readonly CueStep[];
}>;

/** Pure fold of steps[0 .. beats[beat].end). beat may equal beats.length (finished frame). */
export function frameAt(steps: readonly Step[], beat: number): PresentationFrame {
  const beats = beatsOf(steps);
  if (!Number.isInteger(beat) || beat < 0 || beat > beats.length) throw new RangeError(`beat out of range: ${beat}`);
  const finished = beat === beats.length;
  const cur = finished ? null : beats[beat] ?? null;
  const end = cur ? cur.end : steps.length;
  let background: VisualRef | null = null, cg: VisualRef | null = null, music: string | null = null;
  let fade: PresentationFrame["fade"] = "clear";
  for (let i = 0; i < end; i++) {
    const s = steps[i]!;
    switch (s.kind) {
      case "background": background = s.assetId === null ? null : { assetId: s.assetId }; break;
      case "cg": cg = s.assetId === null ? null : { assetId: s.assetId }; break;
      case "music": music = s.cueId; break;
      case "fade": fade = s.to; break;
      default: break;
    }
  }
  const cues: CueStep[] = [];
  if (cur) for (let i = cur.start; i < cur.end; i++) {
    const s = steps[i]!;
    if (s.kind === "sound" || s.kind === "fx") cues.push(s);
  }
  const wait = cur && cur.wait !== null ? steps[cur.wait] as WaitStep : null;
  return { beat, total: beats.length, finished, background, cg, music, fade, wait, cues };
}

/** Choice options must be answered by scene-choose; plain waits advance by op:scene-progress. */
export function waitNeedsChoice(frame: PresentationFrame): boolean {
  return frame.wait !== null && frame.wait.kind === "choice";
}
/** Persist cadence of the in-memory cursor (op:scene-progress): every PERSIST_EVERY beats, on visibility
 * hidden, and before ANY scene command (scene-choose/scene-skip commit the cursor themselves); the end
 * commits op:scene-complete. */
export const PERSIST_EVERY = 8;
