// Battle run loop (00 §5.4, DD09/DD10). Owned by the app, shared with the engine: the loop rules below
// are the contract and must not change here. Frame time only decides HOW MANY fixed ticks run; each
// tick samples input once, so the same tick input sequence gives the same result at any frame rate
// (V09/Q01). Rendering and audio receive copies (projection, drained cues) and cannot affect the sim
// (V10). The renderer is injected as a function because app/ may not import render/.
//
// onFrame(nowMs):
//   acc += min(nowMs - last, 250); last = nowMs
//   while acc >= 1000/60 and n < MAX_TICKS_PER_FRAME: sample → step({tick, move, skill}); consume skill
//   if n == MAX and acc >= 1000/60: acc = 0          (catch-up dropped; result stays input-defined)
//   cues = drainCues() → onCues
//   result → stop → onTerminal  |  every CHECKPOINT_TICKS (no commit in flight) → onCheckpoint
//   draw(project(), prev, alpha = acc / (1000/60))
import { MAX_TICKS_PER_FRAME, TICK_HZ } from "../contracts/battle.ts";
import type { BattleCheckpoint, BattleConfig, BattleProjection, BattleResult, BattleSession, JsonValue, RunnerInput, VisualCue } from "../contracts/battle.ts";
import type { FrameClockPort, InputPort } from "../contracts/ports.ts";

export const FRAME_MS = 1000 / TICK_HZ;
/** max real-time delta folded into one frame (tab switches, long GC pauses) */
export const MAX_FRAME_DELTA_MS = 250;
/** checkpoint period: 300 ticks = 5 s (00 §5.4 recovery loss bound) */
export const CHECKPOINT_TICKS = 300;

type AnySession = BattleSession<BattleConfig, RunnerInput, BattleResult, JsonValue>;

export type LoopDeps<S extends AnySession> = Readonly<{
  session: S;
  clock: FrameClockPort;
  input: InputPort;
  draw(cur: BattleProjection, prev: BattleProjection | null, alpha: number, nowMs: number): void;
  onCues(cues: readonly VisualCue[], nowMs: number): void;
  /** terminal result (loop already stopped) → op:terminal then op:settle (V0-09/V0-10) */
  onTerminal(result: NonNullable<ReturnType<S["result"]>>): void;
  /** op:checkpoint; a returned promise marks a commit in flight (no new checkpoint until it settles) */
  onCheckpoint?(checkpoint: ReturnType<S["snapshot"]>): Promise<unknown> | void;
}>;

export interface BattleLoop {
  start(): void;
  /** user pause or page hidden: no frames, no ticks; resume restarts the frame clock without a jump */
  pause(): void;
  resume(): void;
  /** player quit: session.abort() → onTerminal (idempotent; the abort-battle command is V0-10) */
  abort(): void;
  stop(): void;
  readonly state: "idle" | "running" | "paused" | "ended";
  /** ticks stepped so far by this loop (evidence for V09) */
  readonly ticks: number;
}

export function createBattleLoop<S extends AnySession>(deps: LoopDeps<S>): BattleLoop {
  const { session, clock, input } = deps;
  let state: BattleLoop["state"] = "idle";
  let cancel: (() => void) | null = null;
  let last: number | null = null;
  let acc = 0;
  let prev: BattleProjection | null = null;
  let tick = session.project().tick;
  let lastCkpt = tick;
  let stepped = 0;
  let inFlight = false;

  const schedule = () => { cancel = clock.request(onFrame); };
  const end = (result: NonNullable<ReturnType<S["result"]>>) => {
    state = "ended"; cancel?.(); cancel = null;
    deps.onTerminal(result);
  };

  function onFrame(nowMs: number): void {
    cancel = null;
    if (state !== "running") return;
    if (last === null) last = nowMs;
    acc += Math.min(Math.max(nowMs - last, 0), MAX_FRAME_DELTA_MS);
    last = nowMs;
    let n = 0;
    while (acc >= FRAME_MS && n < MAX_TICKS_PER_FRAME) {
      const before = session.project();
      const s = input.sample();
      session.step({ tick: tick + 1, move: s.move, skill: s.skill });
      if (s.skill) input.consumeSkill();
      tick += 1; stepped += 1; n += 1; acc -= FRAME_MS;
      prev = before;
      if (session.result() !== null) break;
    }
    if (n === MAX_TICKS_PER_FRAME && acc >= FRAME_MS) acc = 0;
    const cues = session.drainCues();
    if (cues.length > 0) deps.onCues(cues, nowMs);
    const cur = session.project();
    const r = session.result() as ReturnType<S["result"]>;
    if (r !== null) {
      deps.draw(cur, prev, 1, nowMs);
      end(r as NonNullable<ReturnType<S["result"]>>);
      return;
    }
    if (deps.onCheckpoint && !inFlight && tick - lastCkpt >= CHECKPOINT_TICKS) {
      lastCkpt = tick;
      const p = deps.onCheckpoint(session.snapshot() as ReturnType<S["snapshot"]>);
      if (p && typeof (p as Promise<unknown>).then === "function") {
        inFlight = true;
        (p as Promise<unknown>).then(() => { inFlight = false; }, () => { inFlight = false; });  // failure: retry next period
      }
    }
    deps.draw(cur, prev, acc / FRAME_MS, nowMs);
    schedule();
  }

  return {
    start() { if (state !== "idle") return; state = "running"; last = null; schedule(); },
    pause() { if (state !== "running") return; state = "paused"; cancel?.(); cancel = null; },
    resume() { if (state !== "paused") return; state = "running"; last = null; schedule(); },
    abort() {
      if (state === "ended") return;
      const r = session.abort() as NonNullable<ReturnType<S["result"]>>;
      const cues = session.drainCues();
      if (cues.length > 0) deps.onCues(cues, last ?? 0);
      end(r);
    },
    stop() { cancel?.(); cancel = null; if (state !== "ended") state = "ended"; },
    get state() { return state; },
    get ticks() { return stepped; },
  };
}
